import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../components/ui/Page';
import { ReviewRequests } from '../../components/registration/ReviewRequests';

export function AdminRegistrationPage() {
  const { t } = useTranslation();
  return (
    <div>
      <PageHeader
        title={t('طلبات تسجيل المقررات')}
        description={t('راجع طلبات الطلاب لتسجيل المقررات. تظهر المعدلات وأقل التقديرات والإنذارات لمساعدتك في اتخاذ القرار.')}
      />
      <ReviewRequests />
    </div>
  );
}
