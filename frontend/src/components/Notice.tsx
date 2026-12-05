import { Icon } from '@/components/Icon';
import styles from './Notice.module.css';

interface NoticeProps {
  type: 'success' | 'error';
  message: string;
}

export function Notice({ type, message }: NoticeProps) {
  return (
    <p
      className={type === 'success' ? styles.success : styles.error}
      role={type === 'success' ? 'status' : 'alert'}
    >
      <Icon name={type === 'success' ? 'check' : 'alert'} size={18} />
      <span>{message}</span>
    </p>
  );
}
