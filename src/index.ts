import { unstable_v2_createSession } from '@anthropic-ai/claude-agent-sdk';

interface MessageContent {
  type: 'text' | 'image' | 'code';
  text?: string;
  url?: string;
  language?: string;
}
async function main() {
  const session = unstable_v2_createSession({ model: 'sonnet' });
  await session.send('Tell me a joke about programming.');
  for (let i = 0; i < 5; i++) {
    for await (const msg of session.stream()) {
      if (msg.type === 'assistant') {
        const text = msg.message.content
          .filter((block: MessageContent) => block.type === 'text')
          .map((block: MessageContent) => block.text)
          .join('');
        console.log(text);
        await session.send('Another one!');
      }
    }
  }
  session.close();
}

main();
