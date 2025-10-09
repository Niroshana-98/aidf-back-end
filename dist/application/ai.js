"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.respondToAIQuery = void 0;
const openai_1 = require("openai");
const Hotel_1 = __importDefault(require("../infrastructure/entities/Hotel"));
const openai = new openai_1.OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});
const messages = [];
const respondToAIQuery = async (req, res, next) => {
    try {
        const { query } = req.body;
        const hotelsData = await Hotel_1.default.find();
        const response = await openai.responses.create({
            model: "gpt-5",
            instructions: `You are a helpful assistant that helps users to choose a hotel for a vibe they describe. the availble hotels are given below. Based on that recommend them a hotel along with the information: ${JSON.stringify(hotelsData)}`,
            input: query,
        });
        const aiResponse = response.output
            .filter((o) => o.type === "message")
            .map((el) => {
            return el.content
                .filter((c) => c.type === "output_text")
                .map((t) => t.text)
                .join("\n");
        })
            .join("\n");
        messages.push({
            role: "assistant",
            content: aiResponse,
        });
        console.log(messages);
        res.status(200).json({
            response: aiResponse,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.respondToAIQuery = respondToAIQuery;
//# sourceMappingURL=ai.js.map