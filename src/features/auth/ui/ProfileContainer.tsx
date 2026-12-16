import { useEffect, useState, type FormEvent } from 'react';
import { Badge, Button, Card, Input, QueryState } from '@/shared/ui';
import { getErrorMessage } from '@/shared/api/errors';
import { useAppDispatch } from '@/app/store/hooks';
import { toastRequested } from '@/shared/model/events';
import type { User } from '@/shared/api/contracts';
import { useGetMeQuery, useUpdateProfileMutation } from '../api/authApi';
import styles from './auth.module.css';

/** Container: fetches the fresh profile from the server and saves edits. */
export function ProfileContainer() {
  const query = useGetMeQuery();
  return (
    <QueryState data={query.data} isLoading={query.isLoading} isFetching={query.isFetching} error={query.error} onRetry={query.refetch}>
      {(user) => <ProfileEditor user={user} />}
    </QueryState>
  );
}

function ProfileEditor({ user }: { user: User }) {
  const dispatch = useAppDispatch();
  const [update, { isLoading, error }] = useUpdateProfileMutation();
  const [name, setName] = useState(user.name);
  const [team, setTeam] = useState(user.team);
  useEffect(() => {
    setName(user.name);
    setTeam(user.team);
  }, [user]);

  const dirty = name !== user.name || team !== user.team;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await update({ name, team }).unwrap();
      dispatch(toastRequested({ tone: 'success', message: 'Profile saved' }));
    } catch {
      /* error is rendered from mutation state */
    }
  };

  return (
    <div className={styles.profileGrid}>
      <Card>
        <div className={styles.profileHead}>
          <span className={`${styles.avatar} ${styles.avatarLg}`}>{user.initials}</span>
          <div>
            <h2 className={styles.profileName}>{user.name}</h2>
            <p className={styles.profileMeta}>{user.email}</p>
            <div className={styles.profileBadges}>
              <Badge tone="info">{user.role}</Badge>
              <Badge>{user.team}</Badge>
            </div>
          </div>
        </div>
      </Card>
      <Card title="Edit profile">
        <form className={styles.profileForm} onSubmit={submit}>
          <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Team" value={team} onChange={(e) => setTeam(e.target.value)} />
          <Input label="Email" value={user.email} disabled />
          {error && <p className={styles.error} role="alert">{getErrorMessage(error)}</p>}
          <div>
            <Button type="submit" loading={isLoading} disabled={!dirty}>
              Save changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
