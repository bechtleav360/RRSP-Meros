import * as React from 'react'
import { TypeContext, EntityDetail, AutoLine, DateTimeLine } from '@framework/Lines'
import { SearchControl } from '@framework/Search'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { ProjectSprintMixin, ProjectTeamEntity, SprintConfigurationEmbedded, SprintEntity, SprintMessage } from '../Meros.Planning.Sprint';
import { useInDB } from '../../../../Framework/Signum/React/Finder';
import { DateTime } from 'luxon'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal';
import { JavascriptMessage } from '@framework/Signum.Entities';
import { useForceUpdate } from '../../../../Framework/Signum/React/Hooks';
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine';
import ListCommandsPlugin from '../../../../Framework/Extensions/Signum.HtmlEditor/Plugins/ListCommandsPlugin';
import BasicCommandsPlugin from '../../../../Framework/Extensions/Signum.HtmlEditor/Plugins/BasicCommandsPlugin';
import LinksPlugin from '../../../../Framework/Extensions/Signum.HtmlEditor/Plugins/LinksPlugin';

export default function ProjectSprint(p: { ctx: TypeContext<ProjectEntity> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx;
  var sprintCount = useInDB(ctx.value, ProjectEntity.token(p => p.entity).expression<SprintEntity[]>("Sprints").count(), [p.ctx.value]);
  var plugins = [
    new ListCommandsPlugin(),
    new BasicCommandsPlugin(),
    new LinksPlugin(),
  ];

  return (
    <div>
      <EntityDetail ctx={ctx.subCtx(ProjectSprintMixin).subCtx(p => p.sprintSetting)} avoidFieldSet readOnly={sprintCount ? true : undefined}
        getComponent={(ectx: TypeContext<SprintConfigurationEmbedded>) => <div>
          <div className="row">
            <div className="col-sm-4">
              <AutoLine ctx={ectx.subCtx(i => i.duration)} />
              <DateTimeLine ctx={ectx.subCtx(i => i.startDate)} onChange={async e => {
                if (e.newValue) {
                  var date = DateTime.fromISO(e.newValue);
                  if (!date.startOf('week').equals(date)) {
                    await MessageModal.show({
                      style: 'error',
                      title: JavascriptMessage.error.niceToString(),
                      message: SprintMessage.OnlyFirstDayOfTheWeekCouldBeSelected.niceToString(),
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
            <label>{ProjectEntity.mixinNicePropertyName(ProjectSprintMixin, s => s.importantLinks)}</label>
            <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(ProjectSprintMixin).subCtx(s => s.importantLinks)} plugins={plugins} />
          </div>
          <div className='mt-2'>
            <label>{ProjectEntity.mixinNicePropertyName(ProjectSprintMixin, s => s.projectValues)}</label>
            <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(ProjectSprintMixin).subCtx(s => s.projectValues)} />
          </div>
          <div className='mt-2'>
            <label>{ProjectEntity.mixinNicePropertyName(ProjectSprintMixin, s => s.projectRules)}</label>
            <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(ProjectSprintMixin).subCtx(s => s.projectRules)} />
          </div>
          <div className='mt-2'>
            <label>{ProjectEntity.mixinNicePropertyName(ProjectSprintMixin, s => s.topicStorage)}</label>
            <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(ProjectSprintMixin).subCtx(s => s.topicStorage)} />
          </div>
          <div className='mt-2'>
            <label>{ProjectEntity.mixinNicePropertyName(ProjectSprintMixin, s => s.fines)}</label>
            <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(ProjectSprintMixin).subCtx(s => s.fines)} />
          </div>
        </div>}
      />
    </div>
  );
}
