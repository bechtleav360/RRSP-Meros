import * as React from 'react'
import { AutoLine, EntityCombo, EntityLine, EntityStrip, TypeContext } from '@framework/Lines'
import {
  CareerPathEntity, CareerPathLevelEntity, CareerPathOperation,
  PracticeEntity, SkillEntity, SkillLiteModel, UserCareerMixin
} from '../Meros.Career';
import { ColumnOption, SearchControl, SearchControlHandler } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { useForceUpdate } from '@framework/Hooks';
import { OperationButton } from '@framework/Operations/EntityOperations';
import { EntityOperationContext } from '@framework/Operations';
import { RadarChart, UserSkillPack, SkillValue } from '../Skills/RadarChart';
import { getRatingValue } from '../Skills/StarLevel';
import { Finder } from '@framework/Finder';
import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import { Lite } from '@framework/Signum.Entities';



export default function CarrerPath(p: { ctx: TypeContext<CareerPathEntity>; }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const refPositions = React.useRef<SearchControlHandler>(null);
  const refUsers = React.useRef<SearchControlHandler>(null);
  
  const generalSkills = Finder.useFetchLites({
    queryName: SkillEntity,
    filterOptions: [{
      token: SkillEntity.token(a => a.entity.group.entity!.isGeneral),
      value: true
    }],
    orderOptions: [{
      token: SkillEntity.token(a => a.entity.order),
      orderType: "Ascending",
    }]
  }) ?? [];

  const [showSpecific, setShowSpecific] = React.useState<boolean>(true);
  const [showGeneral, setShowGeneral] = React.useState<boolean>(false);

  const specificSkills = ctx.value.specificSkills.map(a => a.element);

  const allSkills = [
    ...(showGeneral ? generalSkills : []),
    ...(showSpecific ? specificSkills : [])
  ];

  function getName(skill: Lite<SkillEntity>) : string {
    return (skill.model as SkillLiteModel).name;
  }

  return (
    <div>

      <div className="row">
        <div className="col-sm-6 d-flex flex-column">
          <div>
            <AutoLine ctx={ctx.subCtx(s => s.name)} />
            <EntityCombo ctx={ctx.subCtx(s => s.organizationalUnit)} onChange={() => {
              ctx.value.relatedToPractice = null;
              forceUpdate();
            }} />
            <EntityCombo ctx={ctx.subCtx(s => s.relatedToPractice)} findOptions={{
              queryName: PracticeEntity,
              filterOptions: [{ token: PracticeEntity.token(a => a.organizationalUnit), value: ctx.value.organizationalUnit }]
            }} />
            <EntityStrip ctx={ctx.subCtx(s => s.specificSkills)} labelColumns={2} onChange={forceUpdate} />
          </div>
          <div className="d-flex flex-grow-1">
            <ButtonGroup aria-label="Basic example" className="mt-auto">
              <Button variant="warning" active={showGeneral} onClick={() => setShowGeneral(a => !a)}>General Skills</Button>
              <Button variant="warning" active={showSpecific} onClick={() => setShowSpecific(a => !a)}>Specific Skills</Button>
            </ButtonGroup>
          </div>


        </div>
        <div className="col-sm-6 centered-cell">
          <RadarChart
            skills={allSkills}
            levels={5}
            w={400}
            h={400}
            data={[
            ...refPositions.current?.searchControlLoaded?.state.selectedRows?.map(rr => {
              return ({
                label: rr.entity,
                color: "#5CCFFE",
                skills: [

                  ...(showGeneral ? generalSkills.map(s => ({
                    skill: s,
                    value: refPositions.current?.searchControlLoaded?.tryGetRowValue(rr, "Entity.SalaryRange.Skill[" + getName(s) + "]")?.value ?? null
                  }) as SkillValue) : []),

                  ...(showSpecific ? specificSkills.map(s => ({
                    skill: s,
                    value: refPositions.current?.searchControlLoaded?.tryGetRowValue(rr, "Entity.Skill[" + getName(s) + "]")?.value ?? null
                  }) as SkillValue) : [])
                ]
              } as UserSkillPack)
            }) ?? [],

            ...refUsers.current?.searchControlLoaded?.state.selectedRows?.map(rr => {
              return ({
                label: rr.entity,
                skills: allSkills.map(s => ({
                  skill: s,
                  value: getRatingValue(refUsers.current?.searchControlLoaded?.tryGetRowValue(rr, "Entity.UserSkill[" + getName(s) + "]")?.value as any) ?? null
                }) as SkillValue)
              } as UserSkillPack)
            }) ?? [],
            ].orderByDescending(a => a.skills.sum(a => a.value ?? 0))} />
        </div>
      </div>


      {ctx.value.isNew || <SearchControl showTitle="display-6" ref={refPositions} onSelectionChanged={forceUpdate} onResult={forceUpdate}
        extraButtons={sc => [{
          order: -1,
          button: <OperationButton eoc={EntityOperationContext.fromTypeContext(p.ctx, CareerPathOperation.RegenerateLevels)}
            onOperationClick={async eoc => { await eoc.click(); sc.doSearchPage1(); }} />
        }]}
        findOptions={{
          queryName: CareerPathLevelEntity,
          filterOptions: [{
            token: CareerPathLevelEntity.token(a => a.careerPath),
            value: ctx.value,
          }],
          orderOptions: [{
            token: CareerPathLevelEntity.token(a => a.salaryLevel),
            orderType: "Ascending",
          }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: CareerPathLevelEntity.token(a => a.id) },
            { token: CareerPathLevelEntity.token(a => a.salaryLevel) },

            ...(showGeneral ? generalSkills.map(s => ({
              token: "Entity.SalaryRange.Skill[" + getName(s) + "]",
              displayName: getName(s)
            }) as ColumnOption) : []),

            ...(showSpecific ? specificSkills.map(s => ({
              token: "Entity.Skill[" + getName(s) + "]",
              displayName: getName(s)
            }) as ColumnOption) : []),
            
          ]
        }} />}

      {ctx.value.isNew || <SearchControl showTitle="display-6" ref={refUsers} onSelectionChanged={forceUpdate} onResult={forceUpdate}
        findOptions={{
          queryName: UserEntity,
          filterOptions: [{
            token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.careerPath),
            value: ctx.value,
          }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: UserEntity.token(a => a.id) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.firstName) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.lastName) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedSalaryLevel) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedUserKey), hiddenColumn: true },
            ...allSkills.map(skill => ({
              token: "Entity.UserSkill[" + getName(skill) + "]",
              displayName: getName(skill)
            }) as ColumnOption)
          ]
        }} />}
    </div>
  );
}
