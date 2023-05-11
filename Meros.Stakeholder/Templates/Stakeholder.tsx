import * as React from 'react'
import { ValueLine, EntityLine, TypeContext } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { ProjectStakeholderMixin, StakeholderEntity, StakeholderLogEntity, StakeholderMessage } from '../Meros.Stakeholder';
import { useForceUpdate } from '@framework/Hooks';
import * as Finder from '@framework/Finder';
import { getToString } from '@framework/Signum.Entities';
import { SearchControl, SearchValueLine } from '@framework/Search';
import { ExternalProjectMemberEntity, ProjectEntity, ProjectMemberEntity } from '../../Meros.Project/Meros.Project';

export default function Stakeholder(p: { ctx: TypeContext<StakeholderEntity> }) {
  const forceUpdate = useForceUpdate();

  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var ctx2 = p.ctx.subCtx({ labelColumns: 2 });

  return (
    <div>
      <Tabs id="appTabs" mountOnEnter>
        <Tab eventKey="identification" title={StakeholderMessage.Identification.niceToString()}>
          <div className="row">
            <div className="col-sm-6">
              <EntityLine ctx={ctx.subCtx(s => s.project)} readOnly />
              <EntityLine ctx={ctx.subCtx(b => b.projectMember)}
                onChange={async v => {
                  if (v.newValue == null) {
                    ctx.value.name = getToString(v.newValue);
                    ctx.value.email = null;
                  }
                  else {
                    if (ProjectMemberEntity.isLite(ctx.value.projectMember)) {
                      var m = await Finder.inDBMany(ctx.value.projectMember!, {
                        email: ProjectMemberEntity.token(pm => pm.entity.user.entity?.email),
                        role: ProjectMemberEntity.token(pm => pm.entity.position?.entity?.name),
                      });
                      if (m.email)
                        ctx.value.email = m.email;
                      if (m.role)
                        ctx.value.role = m.role;
                    } else {
                      var ex = await Finder.inDBMany(ctx.value.projectMember!, {
                        email: ExternalProjectMemberEntity.token(pm => pm.entity.email),
                        role: ExternalProjectMemberEntity.token(pm => pm.entity.position?.entity?.name),
                      });
                      if (ex.email)
                        ctx.value.email = ex.email;
                      if (ex.role)
                        ctx.value.role = ex.role;
                    }
                    ctx.value.name = getToString(v.newValue);
                  }
                  ctx.value.modified = true;
                  forceUpdate();
                }}
                findOptionsDictionary={{
                  [ProjectMemberEntity.typeName]: { queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(a => a.project), value: p.ctx.value.project }] },
                  [ExternalProjectMemberEntity.typeName]: {
                    queryName: ExternalProjectMemberEntity, filterOptions: [{ token: ExternalProjectMemberEntity.token(a => a.project), value: p.ctx.value.project }]
                  },
                }} />
              <ValueLine ctx={ctx.subCtx(s => s.name)} readOnly={ctx.value.projectMember != null} />
              <ValueLine ctx={ctx.subCtx(s => s.role)} readOnly={ctx.value.projectMember != null} />
              <ValueLine ctx={ctx.subCtx(s => s.email)} readOnly={ctx.value.projectMember != null} mandatory={'warning'} />
              <ValueLine ctx={ctx.subCtx(s => s.phone)} mandatory={'warning'} />
              <ValueLine ctx={ctx.subCtx(s => s.degreeOfAffectedness)} />
              <ValueLine ctx={ctx.subCtx(s => s.typeOfAffectedness)} />
            </div>
            <div className="col-sm-6">
              <ValueLine ctx={ctx.subCtx(s => s.degreeOfInfluenceOrPower)} />
              <ValueLine ctx={ctx.subCtx(s => s.potentialForConflict)} />
              <ValueLine ctx={ctx.subCtx(s => s.expectations)} />
              <ValueLine ctx={ctx.subCtx(s => s.behavioralStrategy)} readOnly />
              <EntityLine ctx={ctx.subCtx(s => s.responsible)} />
              <ValueLine ctx={ctx.subCtx(s => s.contactGroup)} />
            </div>
          </div>
        </Tab>
        <Tab eventKey="measurePlanning" title={StakeholderMessage.MeasurePlanning.niceToString()}>
          <ValueLine ctx={ctx2.subCtx(s => s.behavioralStrategy)} readOnly />
          {ctx.value.behavioralStrategy == 'Informed' && <SearchValueLine ctx={ctx2.subCtx(s => s.project)} valueToken={ProjectEntity.token(p => p.entity).mixin(ProjectStakeholderMixin).append(s => s.stakeholderStrategies?.informed)} />}
          {ctx.value.behavioralStrategy == 'CloselyManaged' && <SearchValueLine ctx={ctx2.subCtx(s => s.project)} valueToken={ProjectEntity.token(p => p.entity).mixin(ProjectStakeholderMixin).append(s => s.stakeholderStrategies?.closelyManaged)} />}
          {ctx.value.behavioralStrategy == 'Observed' && <SearchValueLine ctx={ctx2.subCtx(s => s.project)} valueToken={ProjectEntity.token(p => p.entity).mixin(ProjectStakeholderMixin).append(s => s.stakeholderStrategies?.observed)} />}
          {ctx.value.behavioralStrategy == 'Satisfied' && <SearchValueLine ctx={ctx2.subCtx(s => s.project)} valueToken={ProjectEntity.token(p => p.entity).mixin(ProjectStakeholderMixin).append(s => s.stakeholderStrategies?.satisfied)} />}          
          <ValueLine ctx={ctx2.subCtx(s => s.partnershipInclusionMeasure)} />
          <ValueLine ctx={ctx2.subCtx(s => s.listeningReactiveMeasure)} />
          <ValueLine ctx={ctx2.subCtx(s => s.restrictiveListeningMeasure)} />
        </Tab>
        <Tab eventKey="log" title={StakeholderLogEntity.nicePluralName()}>
          {!ctx.value.isNew && <SearchControl
            findOptions={{
              queryName: StakeholderLogEntity,
              filterOptions: [{ token: StakeholderLogEntity.token(a => a.stakeholder), value: ctx.value }]
            }}          
          />
          }
        </Tab>
      </Tabs>
    </div>
  );
}

