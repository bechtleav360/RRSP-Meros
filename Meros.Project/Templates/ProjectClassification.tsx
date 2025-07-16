import * as React from 'react'
import { EntityStrip, TypeContext, AutoLine, EntityTable } from '@framework/Lines';
import { PlanningGroupEntity, ProjectClassificationAnswerEmbedded, ProjectClassificationEntity, ProjectClassificationItemEntity, ProjectClassificationMessage } from '../Meros.Project';
import HtmlEditorLine from '../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine';
import { useAPI, useForceUpdate } from '../../../Framework/Signum/React/Hooks';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { getToString, is, JavascriptMessage, newMListElement, toLite } from '../../../Framework/Signum/React/Signum.Entities';
import HtmlViewer from './HtmlViewer';

export default function ProjectClassification(p: { ctx: TypeContext<ProjectClassificationEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <ProjectClassificationWizard ctx={ctx} />
    </div>
  );
}

function ProjectClassificationWizard({ ctx }: { ctx: TypeContext<ProjectClassificationEntity> }) {
  const forceUpdate = useForceUpdate();
  const [step, setStep] = React.useState(0);
  const questions = useAPI(() => Finder.fetchEntities({ queryName: ProjectClassificationItemEntity }), []);

  const questionCtx = React.useMemo(() => {
    if (questions == null)
      return null;
    return TypeContext.root(questions[step]);
  }, [questions, step]);

  const answer = React.useMemo(() => {
    var a = ctx.value.answers[step];
    if (a)
      return a.element;
    a = newMListElement(ProjectClassificationAnswerEmbedded.New());
    ctx.value.answers.push(a);
    return a.element;
  }, [step]);

  if (questions === undefined || questionCtx === undefined)
    return JavascriptMessage.loading.niceToString();

  if (!questionCtx)
    return "There is not any question";

  return (
    <div className="">
      <h5 className=''>{getToString(questionCtx.value)}</h5>

      <div className='ms-5'>
        <HtmlViewer text={questionCtx.value.description} />
      </div>

      <div className='m-5'>
        <strong className=''>{ProjectClassificationMessage.PleaseSelectOneOfTheOptions.niceToString()}</strong>

        <div className="row">
          <div className="col-sm-3">
          </div>
          <div className="col-sm-6">
            {questionCtx.value.answers.map((a, i) =>
              <label className="sf-radio-element my-1" >
                <input type="radio" key={i} value={a.element.title} checked={is(answer.answer, a.element)}
                  onChange={v => {
                    answer.answer = toLite(a.element);
                    answer.score = a.element.score;
                    forceUpdate();
                  }} />
                {" " + a.element.title}
              </label>)}
          </div>
        </div>
      </div>
      <div className='d-flex mt-2 '>
        <button className='btn btn-sm btn-secondary' onClick={e => setStep(a => a - 1)} disabled={step == 0}>Previous</button>
        <button className='btn btn-sm ms-2 btn-secondary' onClick={e => setStep(a => a + 1)} disabled={step == (questions.length - 1)}>Next</button>
      </div>
    </div>
  );
}
