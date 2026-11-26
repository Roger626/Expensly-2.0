import { buildMessages, SYSTEM_PROMPT, CONTACT_TAG } from './chatbot.service';

describe('chatbot buildMessages', () => {
  it('antepone el system prompt y recorta historial a 12', () => {
    const history = Array.from({ length: 20 }, (_, i) => ({ role: 'user' as const, content: `m${i}` }));
    const msgs = buildMessages(history);
    expect(msgs[0]).toEqual({ role: 'system', content: SYSTEM_PROMPT });
    expect(msgs).toHaveLength(13);
    expect(msgs[1].content).toBe('m8');
    expect(msgs.at(-1)!.content).toBe('m19');
  });

  it('el prompt incluye precios del informe y la marca de contacto', () => {
    expect(SYSTEM_PROMPT).toContain('US$ 15/mes');
    expect(SYSTEM_PROMPT).toContain('14 días');
    expect(SYSTEM_PROMPT).toContain(CONTACT_TAG);
  });
});
