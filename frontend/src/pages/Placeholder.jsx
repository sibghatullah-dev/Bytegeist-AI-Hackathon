import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Icon } from '../components/ui/Icon.jsx';

export default function Placeholder({ title, icon = 'construction', message }) {
  return (
    <Card>
      <CardHeader
        icon={<Icon name={icon} className="text-primary" size={28} />}
        title={title}
        subtitle="Coming soon"
      />
      <p className="text-body-md text-on-surface-variant dark:text-outline-variant">
        {message || 'This page will be implemented in a later commit.'}
      </p>
    </Card>
  );
}
