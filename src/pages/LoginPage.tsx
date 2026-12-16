import { LoginContainer } from '@/features/auth';
import { useDocumentTitle } from '@/shared/hooks';
import styles from './pages.module.css';

export default function LoginPage() {
  useDocumentTitle('Sign in');
  return (
    <main className={styles.loginPage}>
      <LoginContainer />
    </main>
  );
}
