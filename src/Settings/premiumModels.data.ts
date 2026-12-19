// Models shown in Settings > Premium Models.
// The prices are examples, copied from openrouter.ai on 19 Dec 2026. Replace them with our own selling prices.
// input and output are US dollars for 1 million tokens. icon is a file name in public/ai.
export type PremiumModel = { name: string; company: string; icon: string; about: string; context: number; input: number; output: number }

export const PREMIUM_MODELS: PremiumModel[] = [
  { name: 'GPT-6.3 Astra', company: 'OpenAI', icon: 'openai', about: 'The strongest OpenAI model, for hard professional work.', context: 1050000, input: 8, output: 40 },
  { name: 'Claude Opus 5.5', company: 'Anthropic', icon: 'claude', about: 'Deep reasoning and long jobs with many steps.', context: 1000000, input: 4, output: 20 },
  { name: 'GPT-6.1 Sol', company: 'OpenAI', icon: 'openai', about: 'Strong with long documents and coding.', context: 1050000, input: 2, output: 10 },
  { name: 'Claude Sonnet 5.5', company: 'Anthropic', icon: 'claude', about: 'A good all-round choice for daily work.', context: 1000000, input: 2, output: 10 },
  { name: 'Gemini Helium', company: 'Google', icon: 'gemini', about: 'Reads text, images, audio and video.', context: 1048576, input: 1.5, output: 7.5 },
  { name: 'Ergo 1.0', company: 'Amazon', icon: 'aws', about: 'Built for business agents that plan and act.', context: 1048576, input: 0.78, output: 2.34 },
  { name: 'Grok 4.7', company: 'xAI', icon: 'grok', about: 'Coding and long technical tasks.', context: 500000, input: 2, output: 6 },
  { name: 'Muse Spark Open', company: 'Meta', icon: 'meta', about: 'Understands large code projects and uses tools.', context: 1048576, input: 1.25, output: 4.25 },
  { name: 'Kimi K3.1 Pro', company: 'Moonshot AI', icon: 'kimi', about: 'Long coding jobs with text and images.', context: 1048576, input: 1.35, output: 6.75 },
  { name: 'Qwen4 Max', company: 'Qwen', icon: 'qwen', about: 'The top Qwen model, for text, images and video.', context: 1000000, input: 1.425, output: 4.275 },
  { name: 'Command A+', company: 'Cohere', icon: 'cohere', about: 'Company workflows with neat, structured answers.', context: 192000, input: 0.3, output: 1.5 },
  { name: 'Nemotron 3.5 Super VL', company: 'NVIDIA', icon: 'nvidia', about: 'Reads documents, screenshots and video.', context: 1048576, input: 0.15, output: 0.47 },
  { name: 'GPT-6 Luna', company: 'OpenAI', icon: 'openai', about: 'Fast and cheap, for chat and simple questions.', context: 1050000, input: 0.1, output: 0.5 },
  { name: 'Claude Haiku 5.5', company: 'Anthropic', icon: 'claude', about: 'Fast and cheap, for summaries and many requests.', context: 1000000, input: 0.1, output: 0.5 },
  { name: 'Mistral 5 Flash', company: 'Mistral', icon: 'mistral', about: 'Low-cost model for text, images and coding.', context: 1048576, input: 0.084, output: 0.24 },
  { name: 'DeepSeek V4.1 Flash', company: 'DeepSeek', icon: 'deepseek', about: 'Low-cost model for coding agents.', context: 1048576, input: 0.034, output: 0.6 },
]

// Amounts offered in the Buy window, in US dollars
export const BUY_AMOUNTS = [1, 5, 10, 25]
