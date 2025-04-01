import * as React from 'react'
import { TypeContext, EntityDetail, AutoLine, DateTimeLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { ProjectSprintMixin, SprintEntity, SprintMessage } from '../Meros.Planning.Sprint';
import { Finder } from '@framework/Finder';
import { DateTime } from 'luxon'
import MessageModal from '@framework/Modals/MessageModal';
import { JavascriptMessage } from '@framework/Signum.Entities';
import { useForceUpdate } from '@framework/Hooks';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { ProjectTeamEntity } from '../../Base/Meros.Planning.Base';
import { ListExtension } from '@extensions/Signum.HtmlEditor/Extensions/ListExtension';
import { BasicCommandsExtensions } from '@extensions/Signum.HtmlEditor/Extensions/BasicCommandsExtension';
import { AutoLinkExtension } from '@extensions/Signum.HtmlEditor/Extensions/LinkExtension/AutoLinkExtension';

export default function ProjectSprint(p: { ctx: TypeContext<ProjectEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx;
  var ctxBasic = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var sprintCount = Finder.useInDB(ctx.value, ProjectEntity.token(p => p.entity).expression<SprintEntity[]>("Sprints").count(), [p.ctx.value]);
  var plugins = [
    new ListExtension(),
    new BasicCommandsExtensions(),
    new AutoLinkExtension(),
  ];

  return (
    <div style={{ overflowX: 'hidden' }}>
      <EntityDetail ctx={ctx.subCtx(ProjectSprintMixin).subCtx(p => p.sprintSetting)} avoidFieldSet readOnly={sprintCount ? true : undefined}
        getComponent={ectx => <div>
          <div className="row">
            <div className="col-sm-4">
              <AutoLine ctx={ectx.subCtx(i => i.duration)} />
              <DateTimeLine ctx={ectx.subCtx(i => i.startDate)} onChange={async e => {
                if (e.newValue) {
                  var date = DateTime.fromISO(e.newValue);
                  if (date.weekday > 5) {
                    await MessageModal.show({
                      style: 'error',
                      title: JavascriptMessage.error.niceToString(),
                      message: SprintMessage.OnlyWorkingDaysOfTheWeekCanBeSelected.niceToString(),
                      icon: 'error',
                      buttons: 'ok'
                    });
                    ectx.value.startDate = e.oldValue;
                    forceUpdate();
                  }
                }
              }} />
            </div>
            <div className="col-sm-8">
              {!ctx.value.isNew && <fieldset className="my-0 pt-0">
                <legend className='mt-0 pt-0 pb-2'>{ProjectTeamEntity.nicePluralName()}</legend>
                <SearchControl findOptions={{ queryName: ProjectTeamEntity, filterOptions: [{ token: ProjectTeamEntity.token(t => t.project), value: ctx.value, frozen: true }] }} />
              </fieldset>}
            </div>
          </div>
          <div>
            <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctxBasic.subCtx(ProjectSprintMixin).subCtx(s => s.importantLinks)} plugins={plugins} />
          </div>
          <div className='mt-2'>
            <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctxBasic.subCtx(ProjectSprintMixin).subCtx(s => s.projectValues)} />
          </div>
          <div className='mt-2'>
            <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctxBasic.subCtx(ProjectSprintMixin).subCtx(s => s.projectRules)} />
          </div>
        </div>}
      />
    </div>
  );
}
