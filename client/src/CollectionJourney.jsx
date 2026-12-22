import { Check } from 'lucide-react';
import { useLanguage } from './language';

const steps = [
  { key: 'reported', complete: () => true },
  { key: 'verified', complete: (report) => Boolean(report.verified) },
  { key: 'inProgress', complete: (report) => ['In Progress', 'Collected'].includes(report.status) },
  { key: 'collected', complete: (report) => report.status === 'Collected' },
];

function getCurrentStep(report) {
  if (report.status === 'Collected') return 3;
  if (report.status === 'In Progress') return 2;
  return report.verified ? 1 : 0;
}

export default function CollectionJourney({ report, compact = false }) {
  const { t } = useLanguage();
  const currentStep = getCurrentStep(report);
  const completedSteps = steps.filter((step) => step.complete(report)).length;

  return <div
    className={`collection-journey${compact ? ' collection-journey--compact' : ''}`}
    role="group"
    aria-label={`${t('journey.title')}: ${t(`journey.${steps[currentStep].key}`)}`}
  >
    <ol>
      {steps.map((step, index) => {
        const complete = step.complete(report);
        const current = index === currentStep;
        return <li key={step.key} className={`${complete ? 'is-complete' : ''}${current ? ' is-current' : ''}`} aria-current={current ? 'step' : undefined}>
          <span className="journey-marker">{complete ? <Check size={12} aria-hidden="true" /> : index + 1}</span>
          <span className="journey-label">{t(`journey.${step.key}`)}</span>
        </li>;
      })}
    </ol>
    <div className="journey-progress" role="progressbar" aria-label={t('journey.title')} aria-valuemin="0" aria-valuemax={steps.length} aria-valuenow={completedSteps}>
      <span style={{ width: `${(completedSteps / steps.length) * 100}%` }} />
    </div>
  </div>;
}
