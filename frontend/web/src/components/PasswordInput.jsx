import { useState } from 'react';
import { useLanguage } from '../i18n.jsx';

// Password field with a button that reveals or hides what was typed
export default function PasswordInput({ className = '', ...props }) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  return (
    <span className={`password-field ${className}`.trim()}>
      <input {...props} type={visible ? 'text' : 'password'} dir="ltr" />
      <button
        type="button"
        className="password-toggle"
        aria-pressed={visible}
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? t('login.hidePassword') : t('login.showPassword')}
      </button>
    </span>
  );
}
