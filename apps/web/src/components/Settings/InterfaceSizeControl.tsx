import {useEffect, useState} from 'react';
import styles from '../../assets/components/FontSizeControl.module.css';

const SIZES: ElectronInterfaceSize[] = [80, 90, 100, 110, 125];

/**
 * Settings → Reading & Editor (slice 4.115): the zoom of the whole window,
 * which the View menu also changes. Desktop only; a browser has its own zoom.
 */
export function InterfaceSizeControl() {
  const [size, setSize] = useState<ElectronInterfaceSize | null>(null);

  useEffect(() => {
    const bridge = window.electronAPI?.interfaceSize;
    if (!bridge) return;
    let cancelled = false;
    void bridge.get().then((saved) => {
      if (!cancelled) setSize(saved);
    });
    const unsubscribe = bridge.onChange(setSize);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  if (size === null) return null;
  return (
    <div className={styles.container} role='group' aria-labelledby='interface-size-heading'>
      <h3 id='interface-size-heading'>Interface size</h3>
      <p className={styles.helper}>
        Scales the whole app on this computer: text, spacing, and controls together. Zoom In, Zoom Out, and
        Actual Size in the View menu change the same setting.
      </p>
      <div className={styles.buttonGroup}>
        {SIZES.map((choice) => (
          <button
            key={choice}
            type='button'
            className={size === choice ? styles.active : ''}
            aria-pressed={size === choice}
            onClick={() => void window.electronAPI?.interfaceSize?.set(choice).then(setSize)}
          >
            {choice}%
          </button>
        ))}
      </div>
    </div>
  );
}
