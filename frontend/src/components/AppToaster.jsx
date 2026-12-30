import { Toaster } from 'react-hot-toast';

export default function AppToaster() {
  return (
    <Toaster
      // Bottom corner, clear of the header buttons and the login form.
      position="bottom-right"
      toastOptions={{
        style: {
          background: 'var(--brand-obsidian)',
          color: 'var(--brand-surface)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 14,
          fontSize: 14,
          fontWeight: 600,
          maxWidth: 380,
        },
        success: {
          iconTheme: {
            primary: 'var(--brand-lime)',
            secondary: 'var(--brand-obsidian)',
          },
        },
        error: {
          duration: 6000,
          iconTheme: {
            primary: 'var(--brand-coral)',
            secondary: 'var(--brand-obsidian)',
          },
          ariaProps: { role: 'alert', 'aria-live': 'assertive' },
        },
      }}
    />
  );
}
