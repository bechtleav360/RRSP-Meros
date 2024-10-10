import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AutoLine, EntityBaseController, EntityCombo, EntityLine, EntityStrip, EntityTable, FindOptionsAutocompleteConfig, TypeContext } from '@framework/Lines'
import {
  CareerPathEntity, CareerPathRangeEntity, CareerPathOperation,
  PracticeEntity, SkillAlternativesGroupEntity, SkillEntity, SkillGroupEntity, SkillLiteModel, SkillWithGroupEmbedded, UserCareerMixin
} from '../Meros.Career';
import { ColumnOption, EntityLink, FindOptions, SearchControl, SearchControlHandler } from '@framework/Search';
import { UserEntity, UserOperation } from '@extensions/Signum.Authorization/Signum.Authorization';
import * as UserCircle from '@extensions/Signum.Authorization/Templates/UserCircle';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { OperationButton } from '@framework/Operations/EntityOperations';
import { EntityOperationContext, Operations } from '@framework/Operations';
import { RadarChart, UserSkillPack, SkillValue } from '../Skills/RadarChart';
import { getLevelValue, getSkillName, useAllSkills } from '../Skills/SkillLevel';
import { Finder } from '@framework/Finder';
import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import { getMixin, getToString, is, Lite, MList, toLite } from '@framework/Signum.Entities';
import { SkillClient } from '../SkillClient';
import { ResultRow } from '@framework/FindOptions';



export default function CareerPath(p: { ctx: TypeContext<CareerPathEntity>; }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const refPositions = React.useRef<SearchControlHandler>(null);
  const refUsers = React.useRef<SearchControlHandler>(null);

  const generalSkills = SkillClient.useGeneralSkills();

  const [asTable, setAsTable] = React.useState(false);

  const [showSkillsGroups, setShowSkillsGroups] = React.useState<Lite<SkillGroupEntity>[] | "general" | null>("general");

  const specificSkillGroups = ctx.value.specificSkills.filter(a => a.element.group != null).map(a => a.element.group).distinctBy(a => a.id);

  React.useEffect(() => {

    if (showSkillsGroups != "general" && showSkillsGroups != null) {

      var filtered = showSkillsGroups.filter(a => !specificSkillGroups.some(b => is(b, a)));
      if (filtered.length == 0) {
        setShowSkillsGroups("general");
      }
      else if (filtered.length != showSkillsGroups.length) {
        setShowSkillsGroups(filtered);
      }
    }
  }, [specificSkillGroups.length]);

  const selectedSkills = showSkillsGroups == null ? [] :
    showSkillsGroups == "general" ? (generalSkills ?? []) :
      ctx.value.specificSkills.filter(mle => mle.element.skill && showSkillsGroups.some(gr => is(mle.element.group, gr))).map(mle => mle.element.skill);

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
            <div className="my-3">
              <div className="text-end">
              <label><input type="checkbox" checked={asTable} onClick={() => setAsTable(!asTable)} /> Show as table</label>
              </div>
              {asTable ?
                <EntityTable ctx={ctx.subCtx(s => s.specificSkills)} avoidFieldSet="display-7" columns={[
                  { property: a => a.skill },
                  { property: a => a.group },
                  { property: a => a.alternativeGroup },
                ]} /> :
                <SkillGroupList ctx={ctx.subCtx(s => s.specificSkills)} onChange={() => { ctx.value.modified = true; forceUpdate(); }} />
              }
            </div>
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
                    showSkillsGroups == null ? [] :
                      showSkillsGroups == "general" ?
                        (generalSkills ?? []).map<SkillValue>(s => ({
                          skill: s,
                          value: refPositions.current?.searchControlLoaded?.tryGetRowValue<number>(rr, "Entity.SalaryRange.Skill[" + getSkillName(s) + "]")?.value ?? null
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
                    value: getLevelValue(refUsers.current?.searchControlLoaded?.tryGetRowValue(rr, "Entity.UserSkill[" + getSkillName(s) + "]")?.value as any) ?? null
                  }) as SkillValue)
                } as UserSkillPack)
              }) ?? [],
            ].orderByDescending(a => a.skills.sum(a => a.value ?? 0))} />
        </div>
      </div>

      <ButtonGroup aria-label="Basic example" className="mt-auto">
        <Button variant="warning" className="me-3" active={showSkillsGroups == "general"} onClick={() => setShowSkillsGroups("general")}>General Skills</Button>

        {specificSkillGroups.map(g => <Button key={g.id} variant="warning" className="me-1" active={Array.isArray(showSkillsGroups) && showSkillsGroups.some(g2 => is(g2, g))} onClick={e => {
          if (e.shiftKey || e.ctrlKey) {
            setShowSkillsGroups(showSkillsGroups == null || showSkillsGroups == "general" ? [g] :
              showSkillsGroups.some(a => is(a, g)) ? showSkillsGroups.filter(ss => !is(ss, g)) : [...showSkillsGroups, g]);
          } else {
            setShowSkillsGroups([g]);
          }

        }}>{getToString(g)}</Button>)}


      </ButtonGroup>


      {!ctx.value.isNew && generalSkills && <SearchControl ctx={ctx} showTitle="display-6" ref={refPositions} onSelectionChanged={forceUpdate}
        onResult={(table, dataChange, sc) => { sc.setState({ selectedRows: table.rows.clone() }); forceUpdate(); }}
        findOptions={{
          queryName: CareerPathRangeEntity,
          filterOptions: [{
            token: CareerPathRangeEntity.token(a => a.careerPath),
            value: ctx.value,
          }],
          orderOptions: [{
            token: CareerPathRangeEntity.token(a => a.salaryRange),
            orderType: "Ascending",
          }, {
              token: CareerPathRangeEntity.token(a => a.subStep),
              orderType: "Ascending",
          }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: CareerPathRangeEntity.token(a => a.id) },
            { token: CareerPathRangeEntity.token(a => a.salaryRange) },
            { token: CareerPathRangeEntity.token(a => a.subStep) },
            ...(showSkillsGroups == null ? [] :
              showSkillsGroups == "general" ? generalSkills.map(s => ({
                token: "Entity.SalaryRange.Skill[" + getSkillName(s) + "]",
                displayName: (s.model as SkillLiteModel).name
              }) as ColumnOption) :
                selectedSkills.map(s => ({
                  token: "Entity.Skill[" + getSkillName(s) + "]",
                  displayName: (s.model as SkillLiteModel).name
                }) as ColumnOption)),
          ]
        }} />}

      {!ctx.value.isNew && generalSkills && <SearchControl ctx={ctx} showTitle="display-6" ref={refUsers} onSelectionChanged={forceUpdate} onResult={forceUpdate}
        findOptions={{
          queryName: UserEntity,
          includeDefaultFilters: true,
          filterOptions: [{
            token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.careerPath),
            value: ctx.value,
          }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: UserEntity.token(a => a.id) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.firstName) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.lastName) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedSalaryRange) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedUserKey), hiddenColumn: true },
            ...selectedSkills.map(skill => ({
              token: "Entity.UserSkill[" + getSkillName(skill) + "]",
              displayName: (skill.model as SkillLiteModel).name
            }) as ColumnOption)
          ]
        }} create={false} extraButtons={scl => [
          {
            order: -1,
            button: <button className="btn btn-info ms-2"
              onClick={async e => {
                e.preventDefault();

                var cpToken = UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.careerPath).toString();

                const users = await Finder.findMany({
                  queryName: UserEntity,
                  includeDefaultFilters: false,
                  filterOptions: Finder.toFilterOptions(scl.props.findOptions.filterOptions)
                    .filter(a => a.token?.toString() != cpToken)
                });

                if (users) {
                  await Promise.all(users.map(async u => {
                    const user = await Navigator.API.fetch(u);

                    getMixin(user, UserCareerMixin).careerPath = toLite(ctx.value);
                    getMixin(user, UserCareerMixin).modified = true;

                    await Operations.API.executeEntity(user, UserOperation.Save);
                  }));

                  scl.doSearchPage1();


                }
              }}>
              <FontAwesomeIcon icon="user-magnifying-glass" /> Enlist user
            </button>
          }]}
      />
      }
    </div>
  );
}

function SkillGroupList(p: { ctx: TypeContext<MList<SkillWithGroupEmbedded>>, onChange: ()=> void }) {

  const [groups, setGroups] = React.useState<Lite<SkillGroupEntity>[]>([]);

  React.useEffect(() => {
    setGroups(p.ctx.value.map(a => a.element.group).distinctBy(a => a.id));
  }, [p.ctx.value]);

  return (
    <div>
      {
        groups.map(gr =>
          <SkillGroup ctx={p.ctx} key={gr.id}
            group={gr}
            onChange={p.onChange}
            onRemove={() => {
              p.ctx.value.extract(a => is(a.element.group, gr));
              setGroups(groups.filter(a => !is(a, gr)));
              p.onChange();
            }} />
        )
      }
      <a href="#" className="lead sf-line-button sf-create" onClick={e => {
        e.preventDefault();
        Finder.find<SkillGroupEntity>({
          queryName: SkillGroupEntity,
          filterOptions: [
            {
              token: SkillGroupEntity.token(a => a.entity),
              operation: "IsNotIn",
              value: p.ctx.value.map(a => a.element.group).notNull().distinctBy(a => a.id)
            }
          ]
        })
          .then(sg => sg && !groups.some(a => is(a, sg)) && setGroups([...groups, sg]));
      }}>
        {EntityBaseController.getCreateIcon()} Add New Skill Group
      </a>
    </div>
  );
}

function SkillGroup(p: { ctx: TypeContext<MList<SkillWithGroupEmbedded>>, group: Lite<SkillGroupEntity>, onRemove: ()=> void, onChange: ()=> void }) {

  const [altGroups, setAltGroups] = React.useState<Lite<SkillAlternativesGroupEntity>[]>([]);

  React.useEffect(() => {
    setAltGroups(p.ctx.value.filter(a => is(a.element.group, p.group)).map(a => a.element.alternativeGroup).notNull().distinctBy(a => a.id));
  }, [p.ctx.value]);



  function getEntityStrip(altGr: Lite<SkillAlternativesGroupEntity> | null) {

    var fo: FindOptions = {
      queryName: SkillEntity,
      filterOptions: [
        {
          token: SkillEntity.token(a => a.isGeneral),
          value: false
        },
        {
          token: SkillEntity.token(a => a.entity),
          operation: "IsNotIn",
          value: [...p.ctx.value.map(a => a.element.skill)]
        }
      ]
    };

    var ac = new FindOptionsAutocompleteConfig(fo);
    ac.getItemFromEntity = (e: SkillWithGroupEmbedded) => Promise.resolve(({ entity: e.skill, columns: [] }) as ResultRow);
    ac.getEntityFromItem = (e: ResultRow) => Promise.resolve(SkillWithGroupEmbedded.New({ skill: e.entity as Lite<SkillEntity>, group: p.group, alternativeGroup: altGr }));


    const label = (altGr && <span>
      <a href="#" className="me-1 sf-line-button sf-remove" onClick={e => {
        e.preventDefault();
        p.ctx.value.extract(a => is(a.element.alternativeGroup, altGr));
        setAltGroups(altGroups.filter(a => !is(a, altGr)));
        p.onChange();
      }}>
        {EntityBaseController.getRemoveIcon()}
      </a>
      {getToString(altGr)} (Alternatives)
    </span>);

    return <EntityStrip label={label} formGroupStyle={altGr ? "Basic" : "None"} ctx={p.ctx}
      find
      onFindMany={() => {
        return Finder.findMany<SkillEntity>(fo)
          .then(skills => skills?.map(s => SkillWithGroupEmbedded.New({ skill: s, group: p.group, alternativeGroup: altGr })))
      }}
      filterRows={rows => rows.filter(r => is(r.value.group, p.group) && is(r.value.alternativeGroup, altGr))}
      autocomplete={ac}
      onChange={p.onChange}
      onView={gr => Navigator.view(gr.skill).then(s => {
        if (!s)
          return undefined;
        gr.skill = toLite(s);
        return gr;
      })}
      onRenderItem={e => Navigator.renderLite(e.skill)} 
      create={false}
    />
  }


  return (
    <div className="mb-3">
      <h3 className="display-7">
        <a href="#" className="sf-line-button sf-remove" onClick={e => {
          e.preventDefault();
          p.onRemove();
      }}>
        {EntityBaseController.getRemoveIcon()}
        </a> {getToString(p.group)}
      </h3>

      {getEntityStrip(null)}

      {
        altGroups.map(altGr => <div className="ms-2">
          {getEntityStrip(altGr)}
        </div>)

      }
      <a href="#"  className="sf-line-button sf-create" onClick={e => {
        e.preventDefault();
        Finder.find<SkillAlternativesGroupEntity>({
          queryName: SkillAlternativesGroupEntity,
          filterOptions: [
            {
              token: SkillAlternativesGroupEntity.token(a => a.entity),
              operation: "IsNotIn",
              value: p.ctx.value.map(a => a.element.alternativeGroup).notNull().distinctBy(a => a.id)
            }
          ]
        })
          .then(ag => {
            if (ag && !altGroups.some(a => is(a, ag)) && !p.ctx.value.some(mle => mle.element.alternativeGroup, ag))
              setAltGroups([...altGroups, ag]);
          });
      }}>
        {EntityBaseController.getCreateIcon()} Add group of alternative skills  
      </a>
    </div>
  );
}
