import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { AutoLine, EntityBaseController, EntityCombo, EntityStrip, EntityTable, EnumLine, FindOptionsAutocompleteConfig, TypeContext } from '@framework/Lines'
import {
  CareerPathEntity, CareerPathEmbedded, CareerSkillGroupEntity, CareerSkillGroupStepEntity, CareerSkillGroupType, PracticeEntity, UserCareerMixin,
  SkillEntity, SkillLiteModel, SkillState
} from '../Meros.Career';
import { ColumnOption, FindOptions, SearchControl, SearchControlHandler } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import * as UserCircle from '@extensions/Signum.Authorization/Templates/UserCircle';
import { Navigator } from '@framework/Navigator';
import { classes } from '@framework/Globals';
import { useForceUpdate } from '@framework/Hooks';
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
import { CareerMarkdown } from '../Career/CareerMarkdown';

export default function CareerPath(p: { ctx: TypeContext<CareerPathEntity>; selectedUser?: Lite<UserEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const selectedUsers = React.useMemo(() => p.selectedUser ? [p.selectedUser] : [], []);
  const refPositions = React.useRef<SearchControlHandler>(null);
  const refUsers = React.useRef<SearchControlHandler>(null);

  const [asTable, setAsTable] = React.useState(false);

  const [selectedSkillGroup, setSelectedSkillsGroup] = React.useState<Lite<CareerSkillGroupEntity> | undefined>(undefined);

  const [isPreview, setIsPreview] = useIsPreview(p.ctx.value);
  
  const selectedSkills = ctx.value.skillGroups.singleOrNull(a => is(selectedSkillGroup, a.element))?.element.skills.flatMap(a => a.element) ?? [];

  return (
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
        <div className="col-sm-6">
          <EntityCombo ctx={ctx.subCtx(s => s.organizationalUnit)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(s => s.minSalaryForDiagram)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(s => s.maxSalaryForDiagram)} />
        </div>
      </div>

      <LinkButton title="Toggle Preview/Edit Mode" onClick={e => { setIsPreview(!isPreview); }}>
        <FontAwesomeIcon icon={isPreview ? "edit" : "eye"} className="me-1" />{isPreview ? "Edit" : "Preview"}
      </LinkButton>

      {isPreview ? 
        <CareerMarkdown content={ctx.value.description} /> :
        <AutoLine ctx={ctx.subCtx(s => s.description)} />
      }

      <EntityTable ctx={ctx.subCtx(s => s.skillGroups)} avoidFieldSet="display-7" columns={[
        { property: a => a.name, headerHtmlAttributes: { style: {minWidth: "200px"}} },
        {
    property: a => a.type, headerHtmlAttributes: { style: { minWidth: "150px" } }, 
    template: ctx => <EnumLine ctx={ctx.subCtx(a => a.type)} 
      valueHtmlAttributes={{ className: ctx.value.type == "Specialization" ? "fw-bold" : undefined }}
    optionHtmlAttributes={o => ({ className: o.value == CareerSkillGroupType.value("Specialization") ? "fw-bold" : undefined })} />
  },
        { property: a => a.skills },
      ]} /> 

      <ButtonGroup aria-label="Basic example" className="mt-3" style={{
        flexWrap: "wrap",
        rowGap: "10px",
      }}>
        {ctx.value.skillGroups.map(a => a.element).filter(a => !a.isNew).map(g =>
          <Button key={g.id} variant="outline-secondary" className={classes("me-2", "flex-grow-0", g.type == "Specialization" && "fw-bold")}
            active={is(g, selectedSkillGroup)}
            onClick={e => { setSelectedSkillsGroup(toLite(g)); }}>
            {getToString(g)}
          </Button>)
        }
      </ButtonGroup>

      {!ctx.value.isNew && <SearchControl ctx={ctx} showTitle="display-6" ref={refPositions}
        onSelectionChanged={forceUpdate}
        onResult={(table, dataChange, sc) => { sc.setState({ selectedRows: table.rows.clone() }); forceUpdate(); }}
        findOptions={{
          queryName: CareerSkillGroupStepEntity,
          filterOptions: [{
            token: CareerSkillGroupStepEntity.token(a => a.skillGroup),
            value: selectedSkillGroup,
          }],
          orderOptions: [{
            token: CareerSkillGroupStepEntity.token(a => a.step),
            orderType: "Ascending",
          }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: CareerSkillGroupStepEntity.token(a => a.id) },
            { token: CareerSkillGroupStepEntity.token(a => a.step) },
            ...selectedSkills.map(s => ({
              token: "Entity.[Skill].[" + getSkillName(s) + "]",
              displayName: (s.model as SkillLiteModel).name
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
              token: "Entity.[Skill].[" + getSkillName(s) + "]",
              displayName: (s.model as SkillLiteModel).name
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

