import { useEffect } from 'react';
import { useClinicSite } from '../context/ClinicSiteContext';

export function useDocumentTitle(pageTitle?: string | null): void {
  const { settings } = useClinicSite();

  useEffect(() => {
    const clinicName = settings.clinicName || 'Medical Clinic';
    const trimmed = pageTitle?.trim();
    if (!trimmed || trimmed === clinicName) {
      document.title = clinicName;
    } else {
      document.title = `${trimmed} | ${clinicName}`;
    }
  }, [pageTitle, settings.clinicName]);
}
