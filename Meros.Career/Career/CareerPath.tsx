import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AutoLine, EntityBaseController, EntityCombo, EntityStrip, EntityTable, FindOptionsAutocompleteConfig, TypeContext } from '@framework/Lines'
import {
  CareerPathEntity, CareerPathStepEntity, CareerPathEmbedded, PracticeEntity, UserCareerMixin,
  SkillAlternativesGroupEntity, SkillEntity, SkillGroupEntity, SkillLiteModel, SkillWithGroupEmbedded, SkillState
} from '../Meros.Career';
import { ColumnOption, FindOptions, SearchControl, SearchControlHandler } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import * as UserCircle from '@extensions/Signum.Authorization/Templates/UserCircle';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { RadarChart, UserSkillPack, SkillValue } from '../Skills/RadarChart';
import { getLevelValue, getSkillName } from '../Skills/SkillLevel';
import { Finder } from '@framework/Finder';
import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import { getMixin, getToString, is, Lite, MList, newMListElement, toLite } from '@framework/Signum.Entities';
import { SkillClient } from '../SkillClient';
import { ResultRow } from '@framework/FindOptions';
import Markdown from 'react-markdown';
import { useIsPreview } from '../Skills/Skill';
import { LinkButton } from '@framework/Basics/LinkButton';

function isGroupEqual(a: Lite<SkillGroupEntity> | "general", b: Lite<SkillGroupEntity> | "general"): boolean {

  if (a == b)
    return true;

  if (SkillGroupEntity.isLite(a) &&
    SkillGroupEntity.isLite(b) &&
    is(a, b))
    return true;

  return false;
}

export default function CareerPath(p: { ctx: TypeContext<CareerPathEntity>; selectedUser?: Lite<UserEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const selectedUsers = React.useMemo(() => p.selectedUser ? [p.selectedUser] : [], []);
  const refPositions = React.useRef<SearchControlHandler>(null);
  const refUsers = React.useRef<SearchControlHandler>(null);

  const generalSkills = SkillClient.useGeneralSkills();

  const [asTable, setAsTable] = React.useState(false);

  const [showSkillsGroups, setShowSkillsGroups] = React.useState<(Lite<SkillGroupEntity> | "general")[]>(["general"]);

  const [isPreview, setIsPreview] = useIsPreview(p.ctx.value);

  const specificSkillGroups = ctx.value.specificSkills.filter(a => a.element.group != null).map(a => a.element.group).distinctBy(a => a.id);

  React.useEffect(() => {

    var filtered = showSkillsGroups.filter(a => SkillGroupEntity.isInstance(a) && !specificSkillGroups.some(b => is(b, a)));
    if (filtered.length != showSkillsGroups.length) {
      setShowSkillsGroups(filtered.length == 0 ? ["general"] : filtered);
    }
  }, [specificSkillGroups.length]);

  const selectedSkills = showSkillsGroups.flatMap(gr => gr == "general" ? (generalSkills?.map(skill => ({ skill: skill, ag: null })) ?? []) :
    ctx.value.specificSkills.filter(mle => mle.element.skill && is(mle.element.group, gr)).map(mle => ({ skill: mle.element.skill, ag: mle.element.alternativeGroup })));

  return (
    <div>

      <div className="row">
        <div className="col-sm-6 d-flex flex-column">
          <div>

            <div className="row">
              <div className="col-sm-10">
                <AutoLine ctx={ctx.subCtx(s => s.name)} />
              </div>
              <div className="col-sm-2">
                <AutoLine ctx={ctx.subCtx(s => s.order)} />
              </div>
            </div>


            <div className="row">
              <div className="col-sm-8">
                <EntityCombo ctx={ctx.subCtx(s => s.organizationalUnit)} onChange={() => {
                  ctx.value.relatedToPractice = null;
                  forceUpdate();
                }} />
                <EntityCombo ctx={ctx.subCtx(s => s.relatedToPractice)} findOptions={{
                  queryName: PracticeEntity,
                  filterOptions: [{ token: PracticeEntity.token(a => a.organizationalUnit), value: ctx.value.organizationalUnit }]
                }} />
              </div>
              <div className="col-sm-4">
                <AutoLine ctx={ctx.subCtx(s => s.minSalaryForDiagram)} />
                <AutoLine ctx={ctx.subCtx(s => s.maxSalaryForDiagram)} />
              </div>
            </div>

            <div>
              <div className="text-end">
                <label><input type="checkbox" checked={asTable} onChange={() => setAsTable(!asTable)} /> Show as table</label>
              </div>

              <div className="mt-3">
                <LinkButton title="Toggle Preview/Edit Mode" onClick={e => { setIsPreview(!isPreview); }}>
                  <FontAwesomeIcon icon={isPreview ? "edit" : "eye"} className="me-1" />{isPreview ? "Edit" : "Preview"}
                </LinkButton>

                {isPreview ? (
                  <Markdown>{ctx.value.description}</Markdown>) : (
                  <AutoLine ctx={ctx.subCtx(s => s.description)} />
                )}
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
              ...refPositions.current?.searchControlLoaded?.state.selectedRows?.map<UserSkillPack>(rr => {
                return ({
                  label: rr.entity as Lite<CareerPathStepEntity>,
                  color: "#888",
                  skills:
                    selectedSkills.map<SkillValue>(s => ({
                      skill: s.skill,
                      value: refPositions.current?.searchControlLoaded?.tryGetRowValue<number>(rr, "Entity.[Skill].[" + getSkillName(s.skill) + "]")?.value ?? null
                    }))


                });
              }) ?? [],

              ...refUsers.current?.searchControlLoaded?.state.selectedRows?.map<UserSkillPack>((rr, i, arr) => {
                return ({
                  label: rr.entity as Lite<UserEntity>,
                  color: UserCircle.Options.getUserColor(rr.entity as Lite<UserEntity>),
                  filled: arr.length == 1,
                  skills: selectedSkills.map<SkillValue>(s => {

                    const value = getLevelValue(refUsers.current?.searchControlLoaded?.tryGetRowValue(rr, "Entity.[Skill].[" + getSkillName(s.skill) + "]")?.value as any);
                    return ({
                      skill: s.skill,
                      value: value == "not-allowed" ? null : value
                    });
                  })
                });
              }) ?? [],
            ].orderByDescending(a => a.skills.sum(a => a.value ?? 0))} />
        </div>
      </div>

      <ButtonGroup aria-label="Basic example" className="mt-3">
        {["general" as const, ...specificSkillGroups].map(g =>
          <Button key={g == "general" ? g : g.id} variant="warning" className={g == "general" ? "me-2" : "me-1"}
            active={showSkillsGroups.some(g2 => g2 == g || SkillGroupEntity.isLite(g2) && SkillGroupEntity.isLite(g) && is(g2, g))}
            onClick={e => {
              if (e.shiftKey || e.ctrlKey) {
                setShowSkillsGroups(showSkillsGroups.some(a => isGroupEqual(a, g)) ?
                  showSkillsGroups.filter(ss => !isGroupEqual(ss, g)) :
                  [...showSkillsGroups, g]);
              } else {
                setShowSkillsGroups([g]);
              }
            }}>
            {g == "general" ? "General Skills" : getToString(g)}
          </Button>)
        }
      </ButtonGroup>

      {!ctx.value.isNew && generalSkills && <SearchControl ctx={ctx} showTitle="display-6" ref={refPositions}
        onSelectionChanged={forceUpdate}
        onResult={(table, dataChange, sc) => { sc.setState({ selectedRows: table.rows.clone() }); forceUpdate(); }}
        findOptions={{
          queryName: CareerPathStepEntity,
          filterOptions: [{
            token: CareerPathStepEntity.token(a => a.careerPath),
            value: ctx.value,
          }],
          orderOptions: [{
            token: CareerPathStepEntity.token(a => a.step),
            orderType: "Ascending",
          }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: CareerPathStepEntity.token(a => a.id) },
            { token: CareerPathStepEntity.token(a => a.step) },
            ...selectedSkills.map(s => ({
              token: "Entity.[Skill].[" + getSkillName(s.skill) + "]",
              displayName: (s.skill.model as SkillLiteModel).name
            }) as ColumnOption),
          ]
        }} />}

      {!ctx.value.isNew && generalSkills && <SearchControl ctx={ctx} showTitle="display-6" ref={refUsers}
        onSelectionChanged={(rows, reason) => {
          if (reason != "newResult")
            selectedUsers.clear(); selectedUsers.push(...rows.map(a => a.entity as Lite<UserEntity>).notNull());

          forceUpdate();
        }}
        onResult={(table, dataChange, sc) => {
          if (!sc.props.findOptions.groupResults)
            sc.setState({
              selectedRows: table.rows.filter(a => selectedUsers.some(u => is(u, a.entity)))
            }, () => forceUpdate());
          else
            forceUpdate();
        }}
        findOptions={{
          queryName: UserEntity,
          includeDefaultFilters: true,
          filterOptions: [{
            token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.careerPaths).any().append(cp => cp.careerPath),
            value: ctx.value,
          }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: UserEntity.token(a => a.id) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.firstName) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.lastName) },
            ...selectedSkills.map(s => ({
              token: "Entity.[Skill].[" + getSkillName(s.skill) + "]",
              displayName: (s.skill.model as SkillLiteModel).name
            }) as ColumnOption)
          ]
        }} create={false} extraButtons={scl => [
          {
            order: -1,
            button: <button className="btn btn-info ms-2"
              onClick={async e => {
                e.preventDefault();

                var cpToken = UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.careerPaths).any().append(cp => cp.careerPath).toString();

                const users = await Finder.findMany({
                  queryName: UserEntity,
                  includeDefaultFilters: false,
                  filterOptions: Finder.toFilterOptions(scl.props.findOptions.filterOptions)
                    .filter(a => a.token?.toString() != cpToken)
                });

                if (users) {
                  await Promise.all(users.map(async u => {
                    const user = await Navigator.API.fetch(u);

                    getMixin(user, UserCareerMixin).careerPaths.push(newMListElement(CareerPathEmbedded.New({
                      careerPath: toLite(ctx.value),
                    })));

                    getMixin(user, UserCareerMixin).modified = true;

                    await Navigator.view(user);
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

function SkillGroupList(p: { ctx: TypeContext<MList<SkillWithGroupEmbedded>>, onChange: () => void }) {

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
      <LinkButton title="Add Skill Group" href="#" className="sf-line-button sf-create" onClick={async e => {
        e.preventDefault();
        const skillGroup = await Finder.find<SkillGroupEntity>({
          queryName: SkillGroupEntity,
          filterOptions: [
            {
              token: SkillGroupEntity.token(a => a.entity),
              operation: "IsNotIn",
              value: p.ctx.value.map(a => a.element.group).notNull().distinctBy(a => a.id)
            }
          ]
        });

        if (skillGroup && !groups.some(a => is(a, skillGroup))) {
          // Add the skill group to the groups list
          setGroups([...groups, skillGroup]);

          // TODO: Enable when needed
          // Fetch all skills that belong to this skill group
          // const connectedSkills = await Finder.findMany<SkillEntity>({
          //   queryName: SkillEntity,
          //   filterOptions: [
          //     {
          //       token: SkillEntity.token(a => a.parentSkillGroup),
          //       value: skillGroup
          //     },
          //     {
          //       token: SkillEntity.token(a => a.state),
          //       value: SkillState.value("Accepted")
          //     },
          //   ]
          // });

          // Add all connected skills to the career path
          // if (connectedSkills && connectedSkills.length > 0) {
          //   const newSkillsWithGroup = connectedSkills.map(skill =>
          //     newMListElement(SkillWithGroupEmbedded.New({
          //       skill: skill,
          //       group: skillGroup,
          //       alternativeGroup: null
          //     }))
          //   );

          //   // Filter out skills that are already added to avoid duplicates
          //   const existingSkillIds = new Set(p.ctx.value.map(item => item.element.skill.id));
          //   const uniqueSkillsWithGroup = newSkillsWithGroup.filter(item =>
          //     !existingSkillIds.has(item.element.skill.id)
          //   );

          //   if (uniqueSkillsWithGroup.length > 0) {
          //     p.ctx.value.push(...uniqueSkillsWithGroup);
          //     p.onChange();
          //   }
          // }
        }
      }}>
        {EntityBaseController.getCreateIcon()} Add New Skill Group (with connected skills)
      </LinkButton>
    </div>
  );
}

function SkillGroup(p: { ctx: TypeContext<MList<SkillWithGroupEmbedded>>, group: Lite<SkillGroupEntity>, onRemove: () => void, onChange: () => void }) {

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
      <LinkButton className="me-1 sf-line-button sf-remove" onClick={e => {
        p.ctx.value.extract(a => is(a.element.alternativeGroup, altGr));
        setAltGroups(altGroups.filter(a => !is(a, altGr)));
        p.onChange();
      }} title="Alternative group">
        {EntityBaseController.getRemoveIcon()}
      </LinkButton>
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
    <div className="mb-3 mt-5">
      <h5 className="display-10">
        <LinkButton title="Remove" className="sf-line-button sf-remove" onClick={e => {
          p.onRemove();
        }}>
          {EntityBaseController.getRemoveIcon()}
        </LinkButton> {getToString(p.group)}
      </h5>

      {getEntityStrip(null)}

      {
        altGroups.map(altGr => <div className="ms-2">
          {getEntityStrip(altGr)}
        </div>)

      }
      <LinkButton title="Add Skill Group" href="#" className="sf-line-button sf-create" onClick={e => {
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
      </LinkButton>
    </div>
  );
}
