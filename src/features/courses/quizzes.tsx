import { useTranslation } from 'react-i18next';
import { PreQuizPanel, QuizPanel } from './quiz-panel';
import { VersionPage } from './version-page';

/** One course's pre-test and quiz, with the quiz report once published. */
export function CourseQuizzes({ tenantId, courseId }: { tenantId: string; courseId: string }) {
  const { t } = useTranslation();
  return (
    <VersionPage tenantId={tenantId} courseId={courseId} title={t('courses.admin.quiz.heading')}>
      {(version, canManage) => (
        <>
          {!version.quiz && !version.preQuiz && version.status !== 'DRAFT' && (
            <p className="text-muted-foreground border-2 p-4 text-sm">{t('courses.admin.noQuiz')}</p>
          )}
          <PreQuizPanel tenantId={tenantId} courseId={courseId} version={version} canManage={canManage} />
          <QuizPanel tenantId={tenantId} courseId={courseId} version={version} canManage={canManage} />
        </>
      )}
    </VersionPage>
  );
}
