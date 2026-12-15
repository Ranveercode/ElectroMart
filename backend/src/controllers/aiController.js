const OpenAI = require("openai");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const ChatHistory = require("../models/ChatHistory");

const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

const SEGMENT_SYNONYMS = {
    mobile: "Mobile",
    mobiles: "Mobile",
    phone: "Mobile",
    phones: "Mobile",
    smartphone: "Mobile",
    smartphones: "Mobile",
    laptop: "Laptop",
    laptops: "Laptop",
    watch: "Watch",
    watches: "Watch",
    smartwatch: "Watch",
    smartwatches: "Watch",
    audio: "Audio",
    headphone: "Audio",
    headphones: "Audio",
    earbud: "Audio",
    earbuds: "Audio",
    speaker: "Audio",
    speakers: "Audio",
    tablet: "Tablet",
    tablets: "Tablet",
    accessory: "Accessories",
    accessories: "Accessories",
};

function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getGroqClient() {
    if (!process.env.GROQ_API_KEY) {
        throw new Error("GROQ_API_KEY environment variable is missing");
    }
    return new OpenAI({
        apiKey: process.env.GROQ_API_KEY,
        baseURL: "https://api.groq.com/openai/v1",
    });
}

const tools = [
    {
        type: "function",
        function: {
            name: "search_products",
            description:
                "Search for products in ElectroMart's catalog by keyword, category/segment, or maximum price.",
            parameters: {
                type: "object",
                properties: {
                    query: {
                        type: "string",
                        description: "Search term such as 'laptop', 'headphones', 'phone', or empty string for all",
                    },
                    category: {
                        type: "string",
                        description: "Optional product segment/category",
                    },
                    maxPrice: {
                        type: "number",
                        description: "Optional maximum price in INR",
                    },
                },
            },
        },
    },
    {
        type: "function",
        function: {
            name: "get_cart",
            description: "View the current items and total in the user's shopping cart.",
            parameters: { type: "object", properties: {} },
        },
    },
    {
        type: "function",
        function: {
            name: "add_to_cart",
            description:
                "Add a product to the user's cart. Always call search_products first to get the exact MongoDB productId.",
            parameters: {
                type: "object",
                properties: {
                    productId: { type: "string", description: "Exact MongoDB _id of the product" },
                    quantity: { type: "number", description: "Quantity to add (default 1)" },
                },
                required: ["productId"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "remove_from_cart",
            description: "Remove a product from the user's shopping cart using its MongoDB productId.",
            parameters: {
                type: "object",
                properties: {
                    productId: { type: "string", description: "Exact MongoDB _id of the product" },
                },
                required: ["productId"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "checkout",
            description:
                "Place an order using the items currently in the user's cart. Only call this when the user explicitly provides shipping details and wants to place the order.",
            parameters: {
                type: "object",
                properties: {
                    address: { type: "string", description: "Shipping street address" },
                    city: { type: "string" },
                    postalCode: { type: "string" },
                    country: { type: "string" },
                    phone: { type: "string", description: "Contact phone number" },
                    paymentMethod: {
                        type: "string",
                        enum: ["Cash on Delivery", "UPI", "Credit Card", "Debit Card"],
                    },
                },
                required: ["address", "city", "postalCode", "country", "paymentMethod"],
            },
        },
    },
];

async function executeTool(name, args, userId) {
    switch (name) {
        case "search_products": {
            const filter = {};

            if (args.category && args.category.trim()) {
                const catKey = args.category.trim().toLowerCase();
                const mappedCat = SEGMENT_SYNONYMS[catKey] || args.category.trim();
                filter.segment = new RegExp(escapeRegex(mappedCat), "i");
            }

            if (args.query && args.query.trim()) {
                const words = args.query
                    .trim()
                    .toLowerCase()
                    .split(/\s+/)
                    .filter(Boolean);

                const mappedSegments = [
                    ...new Set(words.map((w) => SEGMENT_SYNONYMS[w]).filter(Boolean)),
                ];
                const nonSegmentWords = words.filter((w) => !SEGMENT_SYNONYMS[w]);

                if (mappedSegments.length > 0 && nonSegmentWords.length === 0) {
                    // Pure category query like "mobile phones" or "smartwatches"
                    filter.segment = {
                        $in: mappedSegments.map((s) => new RegExp(`^${escapeRegex(s)}$`, "i")),
                    };
                } else {
                    const wordConditions = words.map((w) => {
                        const mapped = SEGMENT_SYNONYMS[w];
                        const pattern = mapped
                            ? new RegExp(`${escapeRegex(w)}|${escapeRegex(mapped)}`, "i")
                            : new RegExp(escapeRegex(w), "i");
                        return {
                            $or: [
                                { name: pattern },
                                { description: pattern },
                                { segment: pattern },
                            ],
                        };
                    });
                    filter.$and = wordConditions;
                }
            }

            if (typeof args.maxPrice === "number" && args.maxPrice > 0) {
                filter.price = { $lte: args.maxPrice };
            }

            const products = await Product.find(filter)
                .select("_id name segment price stock description")
                .sort({ price: 1 })
                .limit(10)
                .lean();

            if (products.length === 0) {
                return { found: false, products: [], message: "No matching products found." };
            }
            return { found: true, count: products.length, products };
        }

        case "get_cart": {
            if (!userId) {
                return {
                    success: false,
                    requiresAuth: true,
                    error: "User is not signed in. Ask them to sign in or create an account first.",
                };
            }
            const cart = await Cart.findOne({ user: userId }).populate("items.product").lean();
            if (!cart || !cart.items || cart.items.length === 0) {
                return { items: [], subtotal: 0, message: "Your cart is empty." };
            }
            const items = cart.items
                .filter((i) => i.product)
                .map((i) => ({
                    productId: i.product._id,
                    name: i.product.name,
                    price: i.product.price,
                    quantity: i.quantity,
                    lineTotal: i.product.price * i.quantity,
                }));
            const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
            return { items, subtotal };
        }

        case "add_to_cart": {
            if (!userId) {
                return {
                    success: false,
                    requiresAuth: true,
                    error: "User is not signed in. Ask them to sign in or create an account first.",
                };
            }
            const qty = Math.max(1, Number(args.quantity) || 1);
            const product = await Product.findById(args.productId).lean();
            if (!product) {
                return { success: false, error: "Product not found." };
            }

            let cart = await Cart.findOne({ user: userId });
            if (!cart) {
                cart = new Cart({ user: userId, items: [] });
            }

            const existingIndex = cart.items.findIndex(
                (item) => item.product.toString() === product._id.toString()
            );
            if (existingIndex > -1) {
                cart.items[existingIndex].quantity += qty;
            } else {
                cart.items.push({ product: product._id, quantity: qty });
            }

            await cart.save();
            return {
                success: true,
                productName: product.name,
                addedQuantity: qty,
                newQuantity:
                    existingIndex > -1 ? cart.items[existingIndex].quantity : qty,
            };
        }

        case "remove_from_cart": {
            if (!userId) {
                return {
                    success: false,
                    requiresAuth: true,
                    error: "User is not signed in. Ask them to sign in or create an account first.",
                };
            }
            const cart = await Cart.findOne({ user: userId });
            if (!cart) {
                return { success: false, error: "Cart is empty." };
            }
            const before = cart.items.length;
            cart.items = cart.items.filter(
                (item) => item.product.toString() !== String(args.productId)
            );
            if (cart.items.length === before) {
                return { success: false, error: "Item was not in your cart." };
            }
            await cart.save();
            return { success: true, message: "Item removed from cart." };
        }

        case "checkout": {
            if (!userId) {
                return {
                    success: false,
                    requiresAuth: true,
                    error: "User is not signed in. Ask them to sign in or create an account first.",
                };
            }
            const cart = await Cart.findOne({ user: userId }).populate("items.product");
            if (!cart || cart.items.length === 0) {
                return { success: false, error: "Cannot checkout with an empty cart." };
            }

            const orderItems = cart.items
                .filter((i) => i.product)
                .map((i) => ({
                    name: i.product.name,
                    qty: i.quantity,
                    image: i.product.image,
                    price: i.product.price,
                    product: i.product._id,
                }));

            const itemsPrice = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
            const shippingPrice = 25;
            const taxPrice = Math.round(itemsPrice * 0.08);
            const totalPrice = itemsPrice + shippingPrice + taxPrice;

            const order = await Order.create({
                user: userId,
                orderItems,
                shippingAddress: {
                    address: args.address,
                    city: args.city,
                    postalCode: args.postalCode,
                    country: args.country || "India",
                    phone: args.phone || "",
                },
                paymentMethod: args.paymentMethod || "Cash on Delivery",
                itemsPrice,
                taxPrice,
                shippingPrice,
                totalPrice,
            });

            cart.items = [];
            await cart.save();

            return {
                success: true,
                orderId: order._id,
                totalPrice,
                status: order.status,
            };
        }

        default:
            return { error: `Unknown tool: ${name}` };
    }
}

// Controller
const handleChat = async (req, res) => {
    try {
        const { messages } = req.body;
        const userId = req.user?._id || null;

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({ message: "Messages history is required." });
        }

        const groq = getGroqClient();

        const recentMessages = messages
            .slice(-10)
            .filter((m) => m && (m.role === "user" || m.role === "assistant") && m.content)
            .map((m) => ({ role: m.role, content: String(m.content) }));

        const lastUserMessage = [...recentMessages].reverse().find((m) => m.role === "user");

        const systemPrompt = {
            role: "system",
            content:
                "You are ElectroMart's friendly AI Shopping Assistant. All prices are in Indian Rupees (₹). " +
                "Available product segments in the database are: Mobile, Laptop, Watch, Audio, Tablet, Accessories. " +
                "Use search_products with query/category/maxPrice to search ElectroMart's live MongoDB catalog. " +
                "Never invent product IDs or prices — always call search_products first. " +
                "When listing products, show the product name and price in ₹ clearly. " +
                "If a tool returns requiresAuth: true, politely tell the user to sign in or create an account first.",
        };

        const conversation = [systemPrompt, ...recentMessages];
        let detectedIntent = "chat";
        let apiSuccess = true;
        let requiresAuth = false;

        // Tool-calling loop (max 5 turns)
        let finalReply = "";
        for (let step = 0; step < 5; step++) {
            const completion = await groq.chat.completions.create({
                model: GROQ_MODEL,
                messages: conversation,
                tools,
                tool_choice: "auto",
                temperature: 0.2,
                max_tokens: 600,
            });

            const choice = completion.choices[0]?.message;
            if (!choice) {
                throw new Error("Empty response from AI model");
            }

            if (choice.tool_calls && choice.tool_calls.length > 0) {
                conversation.push(choice);

                for (const toolCall of choice.tool_calls) {
                    const fnName = toolCall.function.name;
                    detectedIntent = fnName;
                    let parsedArgs = {};
                    try {
                        parsedArgs = JSON.parse(toolCall.function.arguments || "{}");
                    } catch {
                        parsedArgs = {};
                    }

                    let toolResult;
                    try {
                        toolResult = await executeTool(fnName, parsedArgs, userId);
                        if (toolResult && toolResult.requiresAuth) {
                            requiresAuth = true;
                        }
                        if (toolResult && toolResult.success === false) {
                            apiSuccess = false;
                        }
                    } catch (toolErr) {
                        apiSuccess = false;
                        toolResult = { error: toolErr.message };
                    }

                    conversation.push({
                        role: "tool",
                        tool_call_id: toolCall.id,
                        content: JSON.stringify(toolResult),
                    });
                }
            } else {
                finalReply = choice.content || "How can I help you with your shopping today?";
                break;
            }
        }

        if (!finalReply) {
            finalReply = "I completed your request. Let me know if you need anything else!";
        }

        // Persist user message and assistant reply to ChatHistory when signed in
        if (userId && lastUserMessage) {
            ChatHistory.insertMany([
                { user: userId, role: "user", content: lastUserMessage.content },
                { user: userId, role: "assistant", content: finalReply },
            ]).catch((err) => console.error("ChatHistory save error:", err.message));
        }

        res.json({
            message: finalReply,
            intent: detectedIntent,
            api_success: apiSuccess,
            requiresAuth,
        });
    } catch (error) {
        console.error("AI Controller Error:", error);
        res.status(500).json({ message: "AI Error: " + error.message });
    }
};

/**
 * GET /api/ai/history
 * Returns the last 5 messages for the logged-in user.
 */
const getChatHistory = async (req, res) => {
    try {
        const userId = req.user._id;
        const history = await ChatHistory.find({ user: userId })
            .sort({ createdAt: -1 })
            .limit(5)
            .lean();

        history.reverse();

        const messages = history.map((msg) => ({
            role: msg.role,
            content: msg.content,
        }));

        res.json({ messages });
    } catch (error) {
        console.error("History Error:", error);
        res.status(500).json({ message: "Failed to load chat history." });
    }
};

module.exports = { handleChat, getChatHistory };
