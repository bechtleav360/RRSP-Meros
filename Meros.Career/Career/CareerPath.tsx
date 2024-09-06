import * as React from 'react'
import { AutoLine, EntityCombo, EntityLine, EntityStrip, TypeContext } from '@framework/Lines'
import {
  CareerPathEntity, CareerPathLevelEntity, CareerPathOperation,
  PracticeEntity, SkillEntity, SkillGroupEntity, SkillLiteModel, UserCareerMixin
} from '../Meros.Career';
import { ColumnOption, SearchControl, SearchControlHandler } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import * as UserCircle from '@extensions/Signum.Authorization/Templates/UserCircle';
import { useForceUpdate } from '@framework/Hooks';
import { OperationButton } from '@framework/Operations/EntityOperations';
import { EntityOperationContext } from '@framework/Operations';
import { RadarChart, UserSkillPack, SkillValue } from '../Skills/RadarChart';
import { getRatingValue, getSkillName, useAllSkills } from '../Skills/SkillLevel';
import { Finder } from '@framework/Finder';
import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import { getToString, is, Lite } from '@framework/Signum.Entities';
import { SkillClient } from '../SkillClient';



export default function CareerPath(p: { ctx: TypeContext<CareerPathEntity>; }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const refPositions = React.useRef<SearchControlHandler>(null);
  const refUsers = React.useRef<SearchControlHandler>(null);

  const generalSkills = SkillClient.useGeneralSkills();

  const [showSkills, setShowSkills] = React.useState<Lite<SkillGroupEntity>[] | "general" | null>("general");

  const specificSkills = ctx.value.specificSkills.map(a => a.element);
  const specificSkillGroups = specificSkills.map(a => (a.model as SkillLiteModel).group).distinctBy(a => a.id);

  React.useEffect(() => {

    if (showSkills != "general" && showSkills != null) {

      var filtered = showSkills.filter(a => !specificSkillGroups.some(b => is(b, a)));
      if (filtered.length == 0) {
        setShowSkills("general");
      }
      else if (filtered.length != showSkills.length) {
        setShowSkills(filtered);
      }
    }
  }, [specificSkillGroups.length]);

  const selectedSkills = showSkills == null ? [] :
    showSkills == "general" ? (generalSkills ?? []) :
      specificSkills.filter(skill => {
        const group = (skill.model as SkillLiteModel).group;
        return showSkills.some(g => is(group, g));
      });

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
            <EntityStrip ctx={ctx.subCtx(s => s.specificSkills)}
              groupElementsBy={d => getToString((d.model as SkillLiteModel).group)}
              labelColumns={2} onChange={forceUpdate} />
          </div>
          <div className="d-flex flex-grow-1">
            <ButtonGroup aria-label="Basic example" className="mt-auto">
              <Button variant="warning" className="me-3" active={showSkills == "general"} onClick={() => setShowSkills("general")}>General Skills</Button>

              {specificSkillGroups.map(g => <Button key={g.id} variant="warning" className="me-1" active={Array.isArray(showSkills) && showSkills.some(g2 => is(g2, g))} onClick={e => {
                if (e.shiftKey || e.ctrlKey) {
                  setShowSkills(showSkills == null || showSkills == "general" ? [g] :
                    showSkills.some(a => is(a, g)) ? showSkills.filter(ss => !is(ss, g)) : [...showSkills, g]);
                } else {
                  setShowSkills([g]);
                }

              }}>{getToString(g)}</Button>)}


            </ButtonGroup>
          </div>


        </div>
        <div className="col-sm-6 centered-cell">
          <RadarChart
            skills={selectedSkills}
            w={400}
            h={400}
            data={[
              ...refPositions.current?.searchControlLoaded?.state.selectedRows?.map(rr => {
                return ({
                  label: rr.entity,
                  color: "#888",
                  skills:
                    showSkills == null ? [] :
                      showSkills == "general" ?
                        (generalSkills ?? []).map<SkillValue>(s => ({
                          skill: s,
                          value: refPositions.current?.searchControlLoaded?.tryGetRowValue<number>(rr, "Entity.SalaryLevel.Skill[" + getSkillName(s) + "]")?.value ?? null
                        })) :
                        selectedSkills.map<SkillValue>(s => ({
                          skill: s,
                          value: refPositions.current?.searchControlLoaded?.tryGetRowValue<number>(rr, "Entity.Skill[" + getSkillName(s) + "]")?.value ?? null
                        }))


                } as UserSkillPack)
              }) ?? [],

              ...refUsers.current?.searchControlLoaded?.state.selectedRows?.map((rr, i, arr) => {
                return ({
                  label: rr.entity,
                  color: UserCircle.Options.getUserColor(rr.entity as Lite<UserEntity>),
                  filled: arr.length == 1,
                  skills: selectedSkills.map(s => ({
                    skill: s,
                    value: getRatingValue(refUsers.current?.searchControlLoaded?.tryGetRowValue(rr, "Entity.UserSkill[" + getSkillName(s) + "]")?.value as any) ?? null
                  }) as SkillValue)
                } as UserSkillPack)
              }) ?? [],
            ].orderByDescending(a => a.skills.sum(a => a.value ?? 0))} />
        </div>
      </div>


      {!ctx.value.isNew && generalSkills && <SearchControl showTitle="display-6" ref={refPositions} onSelectionChanged={forceUpdate}

        onResult={(table, dataChange, sc) => { sc.setState({ selectedRows: table.rows.clone() }); forceUpdate(); }}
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
            ...(showSkills == null ? [] :
              showSkills == "general" ? generalSkills.map(s => ({
                token: "Entity.SalaryLevel.Skill[" + getSkillName(s) + "]",
                displayName: (s.model as SkillLiteModel).name
              }) as ColumnOption) :
                selectedSkills.map(s => ({
                  token: "Entity.Skill[" + getSkillName(s) + "]",
                  displayName: (s.model as SkillLiteModel).name
                }) as ColumnOption)),
          ]
        }} />}

      {!ctx.value.isNew && generalSkills && < SearchControl showTitle="display-6" ref={refUsers} onSelectionChanged={forceUpdate} onResult={forceUpdate}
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
            ...selectedSkills.map(skill => ({
              token: "Entity.UserSkill[" + getSkillName(skill) + "]",
              displayName: (skill.model as SkillLiteModel).name
            }) as ColumnOption)
          ]
        }} />}
    </div>
  );
}

