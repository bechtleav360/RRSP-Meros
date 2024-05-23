import * as React from 'react'
import { useLocation } from 'react-router'
import { DropdownButton, Dropdown } from 'react-bootstrap'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { UserEntity, UserState } from '@extensions/Signum.Authorization/Signum.Authorization'
import { getToString, is, JavascriptMessage, Lite, liteKey, parseLite, SearchMessage, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { classes } from '@framework/Globals'
import * as AppContext from '@framework/AppContext'
import { QueryString } from '@framework/QueryString'
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto'
import { Color, Gradient } from '@framework/Basics/Color'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { PracticeEntity, PracticeMode, SkillEntity, SkillGroupEntity, SkillLevel, SkillMatrixModel, UserCareerMixin, UserSkillEntity, UserSkillMessage } from '../Meros.Career'
import { FilterOption, filterOperations } from '@framework/FindOptions'

export default function SkillMatrixPage() {

  const forceUpdate = useForceUpdate();
  const [refreshCount, setRefreshCount] = React.useState(0);
  const location = useLocation();
  var model = React.useMemo(() => {
    var m = getModelFromSearch(location.search);
    return m; 
  }, []);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  React.useEffect(() => {
    var sm = getModelFromSearch(location.search);
    if (
      model.user != sm.user ||
      model.skillGroup != sm.skillGroup ||
      is(model.skill, sm.skill) ||
      model.level != sm.level)
      AppContext.navigate("/SkillMatrix?" + getSearchFromModel(model), { replace: true });
  }, [model.user, model.skillGroup, model.skill, model.level]);

  const userSkills = useAPI(signal => Finder.getResultTableTyped({
    queryName: UserSkillEntity,
    columnOptionsMode: "ReplaceAll",
    filterOptions: [
      model.practice && (model.practiceMode == "UsersAndSkills" || model.practiceMode == "OnlyUsers") ? { token: UserSkillEntity.token(a => a.user.entity).mixin(UserCareerMixin).append(um => um.position.entity?.practice), value: model.practice } : null,
      model.practice && (model.practiceMode == "UsersAndSkills" || model.practiceMode == "OnlySkills") ? { token: UserSkillEntity.token(a => a.entity).expression<PracticeEntity[]>("Practices").any(), value: model.practice } : null,
      model.user && { token: UserSkillEntity.token(a => a.user), value: model.user },
      model.skill && { token: UserSkillEntity.token(a => a.skill), value: model.skill },
      model.skillGroup && { token: UserSkillEntity.token(a => a.skill.group), value: model.skillGroup },
      model.level && { token: UserSkillEntity.token(a => a.level), value: model.level },
    ]
  }, {
    user: UserSkillEntity.token(a => a.user),
    skill: UserSkillEntity.token(a => a.skill),
    skillName: UserSkillEntity.token(a => a.skill.name),
    skillDescription: UserSkillEntity.token(a => a.skill.description),
    skillGroup: UserSkillEntity.token(a => a.skill.group),
    level: UserSkillEntity.token(a => a.level),
    userSkill: UserSkillEntity.token(a => a.entity),
  }), [refreshCount], { avoidReset: true });

  const users = useAPI(signal => model.user ? [model.user] :
    model.practice && (model.practiceMode == "UsersAndSkills" || model.practiceMode == "OnlyUsers") ? 
    Finder.fetchLites({
    queryName: UserEntity,
    filterOptions: [
      model.practice && (model.practiceMode == "UsersAndSkills" || model.practiceMode == "OnlyUsers") ? { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(um => um.position.entity?.practice), value: model.practice } : null,
      ...SkillMatrixOptions.filterActiveUsers
    ],
  }) : null, [refreshCount], { avoidReset: true });

  const skills = useAPI(signal => model.skill ? [model.skill] :
    model.practice && (model.practiceMode == "UsersAndSkills" || model.practiceMode == "OnlySkills") || model.skillGroup ?
      Finder.fetchLites({
        queryName: SkillEntity,
        filterOptions: [
          model.practice && (model.practiceMode == "UsersAndSkills" || model.practiceMode == "OnlySkills") ? { token: SkillEntity.token(a => a.entity).expression<PracticeEntity[]>("Practices").any(), value: model.practice } : null,
          model.skillGroup && { token: SkillEntity.token(a => a.entity.group), value: model.skillGroup },
        ],
      })
      : null, [refreshCount], { avoidReset: true });

  if (userSkills == undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>


  const gradient = new Gradient([
    {
      value: 0, color: Color.parse("#e8f8ff")},
    { value: 1, color: Color.parse("#0803a1") }
  ]);

  var finalSkills = skills === null ? userSkills.map(a => a.skill).distinctBy()

  return (
    <div>
      <div>
        <h3 className="my-2" style={{ color: "#373a3c" }}>{UserSkillMessage.SkillMatrix.niceToString()}</h3>
      </div>
      <div className="row ">
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.practice)} onChange={forceUpdate}
            helpText={
              <>
                <div className="d-flex">
                  <DropdownButton id={ctx.getUniqueId("sortCombo")} variant="" size="sm" style={{ margin: "-4px", marginLeft: "auto", height: "22px" }} title={PracticeMode.niceToString(model.practiceMode)}>
                    {PracticeMode.values().map(pm => <Dropdown.Item key={pm}
                      active={pm == model.practiceMode}
                      onClick={() => {
                        model.practiceMode = pm;
                        forceUpdate();
                      }}>{PracticeMode.niceToString(pm)}</Dropdown.Item>)}
                  </DropdownButton>
                </div>
              </>} 
          />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.user)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.skillGroup)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.skill)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(m => m.level)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(m => m.title)} onChange={forceUpdate} />
        </div>
      </div>
      <button className="btn btn-primary my-2" onClick={() => setRefreshCount(a => a + 1)}>{SearchMessage.Refresh.niceToString()}</button>
      <button className="btn btn-primary my-2 ms-2" onClick={() => {
        Finder.explore({
          queryName: UserSkillEntity,
          filterOptions: [{ token: UserSkillEntity.token(us => us.user), value: AuthClient.currentUser(), frozen: true }]
        }).then(() => setRefreshCount(a => a + 1));
      }}>{UserSkillMessage.MySkills.niceToString()}</button>
      <div className={classes("mt-3")} >
        {skills && skills.length > 0 &&
          <table className="table table-bordered" style={{ width: "initial" }}>
            <thead className="align-middle text-center" style={{ position: 'sticky', top: 55 }}>
              <tr className="table-primary" >

                <th style={{ minWidth: '250px' }} scope="col" rowSpan={2}>{UserEntity.nicePluralName()}</th>
                {skillGroups?.map(sg => <th
                  key={sg.key}
                  style={{ minWidth: 150, maxWidth: '200px!important' }}
                  scope="col"
                  colSpan={sg.elements.groupBy(ge => liteKey(ge.skill)).length}>
                  <span style={{ whiteSpace: "pre" }}>{sg.key}</span>
                </th>)}
              </tr>
              <tr className="table-primary">
                {skillGroups?.flatMap(g => g.elements.groupBy(ge => liteKey(ge.skill)).map(ssg => <th
                  key={ssg.key} style={{ maxWidth: '150px!important' }} scope="col">
                  <span style={{ whiteSpace: "pre" }} title={ssg.elements.first().skillDescription ?? ""}>{ssg.key}</span>
                </th>))}
              </tr>
            </thead>
            <tbody>
              {skills.groupBy(s => s.user.id).map(ug => {
                var user = ug.elements.first().user;
                return (
                  <tr key={user.id}>
                    <td><div className="d-flex align-items-center"><SmallProfilePhoto user={user} className="me-2" />{getToString(user)}</div></td>
                    {skillGroups?.flatMap(sg => sg.elements.groupBy(sge => liteKey(sge.skill)).map(ssg => <td key={ssg.key} scope="col">
                      <span>{ug.elements.filter(s => getToString(s.skillGroup) == sg.key &&
                        liteKey(s.skill) == ssg.key).map(s => <div key={s.userSkill.id} title={SkillLevel.niceToString(s.level)} style={{ whiteSpace: 'nowrap' }}>
                          <FontAwesomeIcon className="me-1" icon="circle" color={gradient.getColor((SkillLevel.values().indexOf(s.level) + 1) * (1 / SkillLevel.values().length)).toString()} />
                          <a href=""
                          onClick={e => { e.preventDefault(); Navigator.view(s.userSkill).then(); }}
                        >{s.title}</a></div>)}</span>
                    </td>))}
                  </tr>
                );
              })}
            </tbody>
          </table>}
      </div>

    </div>
  );
}

export namespace SkillMatrixOptions {
  export const filterActiveUsers: FilterOption[] = [
    { token: UserEntity.token(a => a.state), value: UserState.value("Active") },
  ];
}

function getModelFromSearch(search: string): SkillMatrixModel {

  var p = QueryString.parse(search);

  var model = SkillMatrixModel.New({
    user: p.user ? (parseLite(p.user) as Lite<UserEntity>) : undefined,
    skillGroup: p.skillGroup ? (parseLite(p.skillGroup) as Lite<SkillGroupEntity>) : undefined,
    skill: p.skill ? (parseLite(p.skill) as Lite<SkillEntity>) : undefined,
    level: p.level ? p.level as SkillLevel: undefined
  });

  return model;
}

function getSearchFromModel(model: SkillMatrixModel): string {
  return QueryString.stringify({
    user: model.user ? liteKey(model.user) : undefined,
    skillGroup: model.skillGroup ? liteKey(model.skillGroup) : undefined,
    skill: model.skill ? liteKey(model.skill) : undefined,
    level: model.level
  });
}
