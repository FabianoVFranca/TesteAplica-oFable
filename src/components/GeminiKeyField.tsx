import { useState } from 'react';
import { getSavedGeminiKey, saveGeminiKey } from '../ai';

/** Campo para salvar/remover a chave pessoal do Google AI Studio. */
export default function GeminiKeyField({
  onSaved,
}: {
  onSaved?: (hasKey: boolean) => void;
}) {
  const [keyInput, setKeyInput] = useState('');
  const hasKey = !!getSavedGeminiKey();

  return (
    <div className="field">
      <label>
        Chave do Google AI Studio (grátis em aistudio.google.com/apikey)
        {hasKey && ' — já salva neste aparelho'}
      </label>
      <div className="row">
        <input
          type="password"
          placeholder={hasKey ? '••••••••••••' : 'Cole a chave AIza…'}
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
        />
        <button
          className="btn-ghost btn-sm"
          style={{ flex: '0 0 auto' }}
          onClick={() => {
            saveGeminiKey(keyInput);
            const saved = !!keyInput.trim();
            setKeyInput('');
            onSaved?.(saved);
          }}
        >
          {keyInput.trim() ? 'Salvar chave' : hasKey ? 'Remover' : 'Salvar'}
        </button>
      </div>
    </div>
  );
}
