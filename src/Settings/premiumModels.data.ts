// Models shown in Settings > Premium Models.
// The prices are examples, copied from openrouter.ai on 19 Dec 2026. Replace them with our own selling prices.
// price is US dollars for 1 million tokens, input and output together (3 input to 1 output tokens). icon is a file name in public/ai.
export type PremiumModel = { name: string; company: string; icon: string; about: string; context: number; price: number }

export const PREMIUM_MODELS: PremiumModel[] = [
  { name: 'GPT-6.3 Astra', company: 'OpenAI', icon: 'openai', about: 'The strongest OpenAI model, for hard professional work.', context: 1050000, price: 16 },
  { name: 'Claude Opus 5.5', company: 'Anthropic', icon: 'claude', about: 'Deep reasoning and long jobs with many steps.', context: 1000000, price: 8 },
  { name: 'GPT-6.1 Sol', company: 'OpenAI', icon: 'openai', about: 'Strong with long documents and coding.', context: 1050000, price: 4 },
  { name: 'Claude Sonnet 5.5', company: 'Anthropic', icon: 'claude', about: 'A good all-round choice for daily work.', context: 1000000, price: 4 },
  { name: 'Gemini Helium', company: 'Google', icon: 'gemini', about: 'Reads text, images, audio and video.', context: 1048576, price: 3 },
  { name: 'Ergo 1.0', company: 'Amazon', icon: 'aws', about: 'Built for business agents that plan and act.', context: 1048576, price: 1.17 },
  { name: 'Grok 4.7', company: 'xAI', icon: 'grok', about: 'Coding and long technical tasks.', context: 500000, price: 3 },
  { name: 'Muse Spark Open', company: 'Meta', icon: 'meta', about: 'Understands large code projects and uses tools.', context: 1048576, price: 2 },
  { name: 'Kimi K3.1 Pro', company: 'Moonshot AI', icon: 'kimi', about: 'Long coding jobs with text and images.', context: 1048576, price: 2.7 },
  { name: 'Qwen4 Max', company: 'Qwen', icon: 'qwen', about: 'The top Qwen model, for text, images and video.', context: 1000000, price: 2.14 },
  { name: 'Command A+', company: 'Cohere', icon: 'cohere', about: 'Company workflows with neat, structured answers.', context: 192000, price: 0.6 },
  { name: 'Nemotron 3.5 Super VL', company: 'NVIDIA', icon: 'nvidia', about: 'Reads documents, screenshots and video.', context: 1048576, price: 0.23 },
  { name: 'GPT-6 Luna', company: 'OpenAI', icon: 'openai', about: 'Fast and cheap, for chat and simple questions.', context: 1050000, price: 0.2 },
  { name: 'Claude Haiku 5.5', company: 'Anthropic', icon: 'claude', about: 'Fast and cheap, for summaries and many requests.', context: 1000000, price: 0.2 },
  { name: 'Mistral 5 Flash', company: 'Mistral', icon: 'mistral', about: 'Low-cost model for text, images and coding.', context: 1048576, price: 0.12 },
  { name: 'DeepSeek V4.1 Flash', company: 'DeepSeek', icon: 'deepseek', about: 'Low-cost model for coding agents.', context: 1048576, price: 0.18 },
]

// What we sell for: the price plus this part of it (0.5 = 50% more)
export const SELLING_MARKUP = 0.5

/** Selling price for 1 million tokens */
export const sellingPrice = (model: PremiumModel) => Math.round(model.price * (1 + SELLING_MARKUP) * 1000) / 1000

// Amounts offered in the Buy window, in US dollars
export const BUY_AMOUNTS = [1, 5, 10, 25]
