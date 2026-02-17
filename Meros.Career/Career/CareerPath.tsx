import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AutoLine, EntityCombo, EntityStrip, TypeContext } from '@framework/Lines'
import {
  CareerPathEntity, CareerPathStepEntity, CareerPathEmbedded, UserCareerMixin,
  SkillEntity, SkillLiteModel
} from '../Meros.Career';
import { ColumnOption, SearchControl, SearchControlHandler } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import * as UserCircle from '@extensions/Signum.Authorization/Templates/UserCircle';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { RadarChart, UserSkillPack, SkillValue } from '../Skills/RadarChart';
import { getLevelValue, getSkillName } from '../Skills/SkillLevel';
import { Finder } from '@framework/Finder';
import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import { getMixin, is, Lite, newMListElement, toLite } from '@framework/Signum.Entities';
import { SkillClient } from '../SkillClient';
import Markdown from 'react-markdown';
import { useIsPreview } from '../Skills/Skill';
import { LinkButton } from '@framework/Basics/LinkButton';


export default function CareerPath(p: { ctx: TypeContext<CareerPathEntity>; selectedUser?: Lite<UserEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const selectedUsers = React.useMemo(() => p.selectedUser ? [p.selectedUser] : [], []);
  const refPositions = React.useRef<SearchControlHandler>(null);
  const refUsers = React.useRef<SearchControlHandler>(null);

  const [isPreview, setIsPreview] = useIsPreview(p.ctx.value);

  const selectedSkills = ctx.value.skills.map(mle => ({ skill: mle.element }));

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
                  forceUpdate();
                }} />
              </div>
              <div className="col-sm-4">
                <AutoLine ctx={ctx.subCtx(s => s.minSalaryForDiagram)} />
                <AutoLine ctx={ctx.subCtx(s => s.maxSalaryForDiagram)} />
              </div>
            </div>

            <div>
              <div className="mt-3">
                <LinkButton title="Toggle Preview/Edit Mode" onClick={e => { setIsPreview(!isPreview); }}>
                  <FontAwesomeIcon icon={isPreview ? "edit" : "eye"} className="me-1" />{isPreview ? "Edit" : "Preview"}
                </LinkButton>

                {isPreview ? (
                  <Markdown>{ctx.value.description}</Markdown>) : (
                  <AutoLine ctx={ctx.subCtx(s => s.description)} />
                )}
              </div>

              <EntityStrip ctx={ctx.subCtx(s => s.skills)}  onChange={() => { forceUpdate(); }} />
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


      {!ctx.value.isNew && <SearchControl ctx={ctx} showTitle="display-6" ref={refPositions}
        onSelectionChanged={forceUpdate}
        onResult={(table, dataChange, sc) => { sc.setState({ selectedRows: table.rows.clone() }); forceUpdate(); }}
        findOptions={{
          queryName: CareerPathStepEntity,
          filterOptions: [{
            token: CareerPathStepEntity.token(a => a.career),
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

      {!ctx.value.isNew && <SearchControl ctx={ctx} showTitle="display-6" ref={refUsers}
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
