import * as React from 'react'
import { EntityStrip, TypeContext, AutoLine, EntityTable, FontAwesomeIcon } from '@framework/Lines';
import { PlanningGroupEntity, ProjectArtifactEntity, ProjectClassificationAnswerEmbedded, ProjectClassificationEntity, ProjectClassificationItemEntity, ProjectClassificationMessage, ProjectClassificationOperation, ProjectClassificationType, ProjectEntity } from '../Meros.Project';
import HtmlEditorLine from '../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine';
import { useAPI, useForceUpdate } from '../../../Framework/Signum/React/Hooks';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { getToString, is, JavascriptMessage, Lite, newMListElement, SearchMessage, toLite } from '../../../Framework/Signum/React/Signum.Entities';
import HtmlViewer from './HtmlViewer';
import { Modal } from 'react-bootstrap';
import { IModalProps, openModal } from '../../../Framework/Signum/React/Modals';
import { Operations } from '../../../Framework/Signum/React/Operations';

function ProjectClassificationModal(p: { project: Lite<ProjectEntity> } & IModalProps<null>): React.JSX.Element | string {
  const [show, setShow] = React.useState(true);
  const [mode, setMode] = React.useState<'welcome' | 'wizard'>('welcome');

  const entity = useAPI(() => Finder.fetchEntities({
    queryName: ProjectClassificationEntity,
    filterOptions: [{ token: ProjectClassificationEntity.token(p => p.project), value: p.project }]
  }).then(res => {
    return res?.firstOrNull() ?? ProjectClassificationEntity.New({ project: p.project });
  }), [p.project]);

  if (entity === undefined)
    return JavascriptMessage.loading.niceToString();

  return (
    <Modal show={show} size="lg" className="message-modal"
      onHide={() => setShow(false)}
      onExited={() => p.onExited!(null)}>

      <div className="modal-header">
        <h4 className="modal-title">
          <FontAwesomeIcon aria-hidden={true} icon='compass' color='lightblue' className='mx-3' /> {ProjectClassificationMessage.ProjectClassificationAndTailoringWizard.niceToString()}
        </h4>
        <button type="button" className="btn-close" onClick={() => setShow(false)} />
      </div>

      <div className="modal-body">
        {mode === 'welcome' && (
          <div className="mb-5 text-left">
            {ProjectClassificationMessage.WelcomeToTheProjectClassificationAndTailoringWizard.niceToString()}
            <div className='mt-2'><strong>{ProjectClassificationMessage.ApplicationGuideLines.niceToString()}</strong></div>
            <ul>
              <li>{ProjectClassificationMessage.EvaluateEachFactorIndependentlyAndObjectively.niceToString()}</li>
              <li>{ProjectClassificationMessage.WhenUncertainChooseTheHigherScorePrecautionaryPrinciple.niceToString()}</li>
              <li>{ProjectClassificationMessage.TheTotalSumIsAGuidelineAlsoConsiderQualitativeFactors.niceToString()}</li>
              <li>{ProjectClassificationMessage.SeekASecondOpinionForComplexEvaluations.niceToString()}</li>
              <li>{ProjectClassificationMessage.DocumentYourEvaluationBasisForLaterTraceability.niceToString()}</li>
            </ul>
            <button className="btn btn-primary" onClick={() => setMode('wizard')}>
              {ProjectClassificationMessage.Start.niceToString()}
              <FontAwesomeIcon aria-hidden={true} icon='arrow-right' color='lightblue' className='ms-2' />
            </button>
          </div>
        )}
        {mode === 'wizard' && (
          <ProjectClassificationWizard
            entity={entity}
            onFinish={() => setShow(false)}
          />
        )}
      </div>
    </Modal>
  );
}

namespace ProjectClassificationModal {
  export function show(project: Lite<ProjectEntity>): Promise<void> {
    return openModal<void>(<ProjectClassificationModal project={project} />);
  }
}

export default ProjectClassificationModal;


function ProjectClassificationWizard({ entity, onFinish }: { entity: ProjectClassificationEntity, onFinish: () => void }) {
  const forceUpdate = useForceUpdate();
  const [step, setStep] = React.useState(0);
  const [showArtifacts, setShowArtifacts] = React.useState(false);

  const questions = useAPI(() => Finder.fetchEntities({
    queryName: ProjectClassificationItemEntity,
    orderOptions: [{ token: ProjectClassificationItemEntity.token(a => a.number), orderType: 'Ascending' }]
  }), []);

  const artifacts = useAPI(() => Finder.fetchEntities({ queryName: ProjectArtifactEntity }), []);

  const question = React.useMemo(() => {
    if (questions == null)
      return null;
    return questions[step];
  }, [questions, step]);

  const answer = React.useMemo(() => {
    var a = entity.answers[step];
    if (a)
      return a.element;
    a = newMListElement(ProjectClassificationAnswerEmbedded.New());
    entity.answers.push(a);
    return a.element;
  }, [step]);

  if (questions === undefined || question === undefined || artifacts === undefined)
    return JavascriptMessage.loading.niceToString();

  if (!question)
    return "There is not any question";

  return (
    <div style={{ height: '60vh', maxHeight: '60vh', overflowY: 'auto', overflowX: 'hidden' }} >
      {!showArtifacts && <div>
        <h5 className='alert alert-info'>{getToString(question)}</h5>

        <div className='ms-2'>
          <HtmlViewer text={question.description} />
        </div>

        <div className='ms-2'>
          {question.answers.map((a, i) =>
            <label className="sf-radio-element my-1" >
              <input type="radio" key={i} value={a.element.title} checked={is(answer.answer, a.element)}
                onChange={v => {
                  answer.answer = toLite(a.element);
                  answer.question = toLite(question);
                  answer.score = a.element.score;
                  answer.modified = true;
                  forceUpdate();
                }} />
              <span className='ms-1'><strong>{a.element.title}: </strong><HtmlViewer text={a.element.description} /></span>
            </label>)}
        </div>
        <div className='d-flex mt-4 ' style={{ position: 'absolute', bottom: 10 }} >
          <button type="button" className='btn btn-sm btn-secondary' onClick={e => setStep(a => a - 1)} disabled={step == 0} aria-disabled={step == 0}>{ProjectClassificationMessage.Previous.niceToString()}</button>
          <button type="button" className='btn btn-sm ms-2 btn-primary' onClick={e => setStep(a => a + 1)} disabled={step == (questions.length - 1)} aria-disabled={step == (questions.length - 1)}>{ProjectClassificationMessage.Next.niceToString()}</button>
          {step == (questions.length - 1) && <button type="button" className='btn btn-sm ms-2 btn-primary' onClick={e => {
            var score = entity.answers.sum(a => a.element.score);
            entity.classification = score < 10 ? 'Small' : score < 17 ? 'Medium' : 'Large';
            Operations.API.executeEntity(entity, ProjectClassificationOperation.Save).then(pack => {
              if (pack) {
                Operations.notifySuccess();
                
                setShowArtifacts(true);
              }
            });
          }
          } >{ProjectClassificationMessage.SaveResults.niceToString()}</button>}
        </div>
      </div>}
      {showArtifacts && <div>
        <div className='mb-4'><strong >{ProjectClassificationMessage.ProjectArtifactsFor0ProjectClassAre.niceToString(entity.classification)}</strong></div>
        {
          artifacts.filter(a => a.classificationTypes.some(a => a.element == entity.classification)).groupBy(a => a.artifactGroup.id).map(gr => <div key={gr.key}>
            <strong>{getToString(gr.elements.first().artifactGroup)}</strong>
            <ul>
              {gr.elements.map(a => <li key={a.id}>{a.artifact}</li>)}
            </ul>
          </div>)
        }
        <div className='mt-4 pe-4 w-100' style={{ position: 'absolute', bottom: 10 }} >
          <button type="button" className='btn btn-sm ms-2 btn-primary' style={{ float: 'right' }} onClick={e => onFinish()} >{JavascriptMessage.ok.niceToString()}</button>
      </div>
      </div>}
    </div>
  );
}
