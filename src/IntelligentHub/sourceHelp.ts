import type { HelpContent } from '../components/HelpTip'

// Help shown by the "?" next to the headings of the Create Agent steps
export const SECTION_HELP: Record<'connectors' | 'folders' | 'apis' | 'skills', HelpContent> = {
  connectors: {
    title: 'Connectors',
    intro: 'Ready-made links to outside services, like Google Drive, Weather API or ACRA.',
    sections: [
      {
        heading: 'How to connect',
        items: [
          { name: '1. Connect', text: 'Go to Knowledge Source → Connectors and click Connect. Sign in or add the key.' },
          { name: '2. Tick it here', text: 'Only connected services show in this list. Tick the ones this agent may use.' },
        ],
      },
      { heading: 'How it works', items: [{ text: 'When the agent answers, it reads live data from the ticked connectors.' }] },
      { heading: 'Example', items: [{ text: 'Tick Weather API, then ask the agent "Will it rain in Chennai this week?"' }] },
    ],
  },
  folders: {
    title: 'Document Folders',
    intro: 'Folders of files you uploaded: PDF, Word, Excel and more.',
    sections: [
      {
        heading: 'How to connect',
        items: [
          { name: '1. Upload', text: 'Go to Documents, create a folder and upload your files into it.' },
          { name: '2. Tick it here', text: 'Tick Document Folders, then the folders this agent may read.' },
        ],
      },
      { heading: 'How it works', items: [{ text: 'The agent searches inside these files and answers from them. New files in a ticked folder are used too.' }] },
      { heading: 'Example', items: [{ text: 'Tick a "Policies" folder, then ask "How many leave days do we get?"' }] },
    ],
  },
  apis: {
    title: 'Custom APIs',
    intro: 'An API of your own system, like your ERP or CRM.',
    sections: [
      {
        heading: 'How to connect',
        items: [
          { name: '1. Add the API', text: 'Go to Knowledge Source → Custom APIs and add its name, URL and key.' },
          { name: '2. Tick it here', text: 'Tick Custom APIs, then the APIs this agent may call.' },
        ],
      },
      { heading: 'How it works', items: [{ text: 'The agent calls the API and uses its reply when it answers.' }] },
      { heading: 'Example', items: [{ text: 'Add your orders API, then ask "How many orders are pending today?"' }] },
    ],
  },
  skills: {
    title: 'Agent Skills',
    sections: [
      { heading: 'What is a skill', items: [{ text: 'A skill is something the agent can do, like analysing data or sending emails. Switch it on to use it, off to stop it.' }] },
      { heading: 'What is Purpose', items: [{ text: 'When you create your own skill, the purpose tells the agent exactly what to do with it.' }] },
      { heading: 'How it works', items: [{ text: 'Only skills that are switched on reach the AI. When a question fits a skill, the agent follows it.' }] },
      {
        heading: 'Example',
        items: [
          { text: 'Skill name: Supplier check' },
          { text: 'Purpose: Compare the supplier with our policy. Answer Pass or Fail first, then give the reasons.' },
          { text: 'Ask the agent "Is ABC Traders okay?" and it answers Pass or Fail with reasons.' },
        ],
      },
    ],
  },
}
