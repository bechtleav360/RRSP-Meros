import * as React from 'react'
import { AutoLine, EntityLine, TypeContext } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { DomainStakeholderMixin, StakeholderEntity, StakeholderLogEntity, StakeholderMessage } from '../Meros.Stakeholder';
import { useForceUpdate } from '@framework/Hooks';
import { Finder } from '@framework/Finder';
import { getToString } from '@framework/Signum.Entities';
import { SearchControl, SearchValueLine } from '@framework/Search';
import { ExternalMemberEntity, ProjectEntity, MemberEntity } from '../../Meros.Project/Meros.Project';
import MemberLine from '../../Meros.Project/Templates/MemberLine';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';
import { PortfolioEntity } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio';

export default function Stakeholder(p: { ctx: TypeContext<StakeholderEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();

  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var ctx2 = p.ctx.subCtx({ labelColumns: 2 });
  const roleLabel =
    ctx.value.domain?.EntityType === ProjectEntity.typeName ? ProjectEntity.niceName() + "-" + StakeholderEntity.nicePropertyName(s => s.role) :
      ctx.value.domain?.EntityType === ProgramEntity.typeName ? ProgramEntity.niceName() + "-" + StakeholderEntity.nicePropertyName(s => s.role) :
        ctx.value.domain?.EntityType === PortfolioEntity.typeName ? PortfolioEntity.niceName() + "-" + StakeholderEntity.nicePropertyName(s => s.role) :
          StakeholderEntity.nicePropertyName(s => s.role);

  return (
    <div>
      <Tabs id="appTabs" mountOnEnter>
        <Tab eventKey="identification" title={StakeholderMessage.Identification.niceToString()}>
          <div className="row">
            <div className="col-sm-6">
              <EntityLine ctx={ctx.subCtx(s => s.domain)} readOnly />
              <MemberLine ctx={ctx.subCtx(b => b.member)} project={ctx.value.domain}
                onChange={async v => {
                  if (v.newValue == null) {
                    ctx.value.name = getToString(v.newValue);
                    ctx.value.email = null;
                  }
                  else {
                    if (MemberEntity.isLite(ctx.value.member)) {
                      var m = await Finder.inDBMany(ctx.value.member!, {
                        email: MemberEntity.token(pm => pm.entity.user.entity?.email),
                        role: MemberEntity.token(pm => pm.entity.position?.entity?.name),
                      });
                      if (m.email)
                        ctx.value.email = m.email;
                      if (m.role)
                        ctx.value.role = m.role;
                    } else {
                      var ex = await Finder.inDBMany(ctx.value.member!, {
                        email: ExternalMemberEntity.token(pm => pm.entity.email),
                        role: ExternalMemberEntity.token(pm => pm.entity.position?.entity?.name),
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
                />
              <AutoLine ctx={ctx.subCtx(s => s.name)} readOnly={ctx.value.member != null ? true : undefined} />
              <AutoLine ctx={ctx.subCtx(s => s.role)} label={roleLabel} readOnly={ExternalMemberEntity.isLite(ctx.value.member) ? true : undefined} />
              <AutoLine ctx={ctx.subCtx(s => s.email)} readOnly={ctx.value.member != null ? true : undefined} mandatory={'warning'} />
              <AutoLine ctx={ctx.subCtx(s => s.email2)} />
              <AutoLine ctx={ctx.subCtx(s => s.phone)} mandatory={'warning'} />
              <AutoLine ctx={ctx.subCtx(s => s.preferredCommunicationType)} />
              <AutoLine ctx={ctx.subCtx(s => s.degreeOfAffectedness)} />
              <AutoLine ctx={ctx.subCtx(s => s.typeOfAffectedness)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(s => s.degreeOfInfluenceOrPower)} />
              <AutoLine ctx={ctx.subCtx(s => s.potentialForConflict)} />
              <AutoLine ctx={ctx.subCtx(s => s.expectations)} />
              <AutoLine ctx={ctx.subCtx(s => s.behavioralStrategy)} readOnly />
              <EntityLine ctx={ctx.subCtx(s => s.responsible)} />
              <AutoLine ctx={ctx.subCtx(s => s.contactGroup)} />
            </div>
          </div>
        </Tab>
        <Tab eventKey="measurePlanning" title={StakeholderMessage.MeasurePlanning.niceToString()}>
          <AutoLine ctx={ctx2.subCtx(s => s.behavioralStrategy)} readOnly />
          {ctx.value.behavioralStrategy == 'Informed' && <SearchValueLine ctx={ctx2.subCtx(s => s.domain)} valueToken={ProjectEntity.token(p => p.entity).mixin(DomainStakeholderMixin).append(s => s.stakeholderStrategies?.informed)} />}
          {ctx.value.behavioralStrategy == 'CloselyManaged' && <SearchValueLine ctx={ctx2.subCtx(s => s.domain)} valueToken={ProjectEntity.token(p => p.entity).mixin(DomainStakeholderMixin).append(s => s.stakeholderStrategies?.closelyManaged)} />}
          {ctx.value.behavioralStrategy == 'Observed' && <SearchValueLine ctx={ctx2.subCtx(s => s.domain)} valueToken={ProjectEntity.token(p => p.entity).mixin(DomainStakeholderMixin).append(s => s.stakeholderStrategies?.observed)} />}
          {ctx.value.behavioralStrategy == 'Satisfied' && <SearchValueLine ctx={ctx2.subCtx(s => s.domain)} valueToken={ProjectEntity.token(p => p.entity).mixin(DomainStakeholderMixin).append(s => s.stakeholderStrategies?.satisfied)} />}          
          <AutoLine ctx={ctx2.subCtx(s => s.partnershipInclusionMeasure)} />
          <AutoLine ctx={ctx2.subCtx(s => s.listeningReactiveMeasure)} />
          <AutoLine ctx={ctx2.subCtx(s => s.restrictiveListeningMeasure)} />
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

