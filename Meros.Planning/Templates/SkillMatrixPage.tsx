import * as React from 'react'
import { useLocation } from 'react-router'
import { TypeContext, ValueLine, EntityLine } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import {
  
  SkillMatrixModel, SkillGroupEntity, SkillSubGroupEntity, UserSkillEntity, SkillLevel, UserSkillMessage
} from '../Agile360.ProMT'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { getToString, is, JavascriptMessage, Lite, liteKey, parseLite, SearchMessage, toLite } from '@framework/Signum.Entities'
import * as Finder from '@framework/Finder'
import * as Navigator from '@framework/Navigator'
import { classes } from '@framework/Globals'
import * as AppContext from '@framework/AppContext'
import { QueryString } from '@framework/QueryString'
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto'
import { Color, Gradient } from '@framework/Basics/Color'
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

interface UserSkillInfo {
  user : Lite<UserEntity>;
  skillSubGroup: Lite<SkillSubGroupEntity>;
  skillSubGroupName: string
  skillSubGroupDescription: string;
  skillGroup: Lite<SkillGroupEntity>;
  title: string;
  level: SkillLevel;
  userSkill: Lite<UserSkillEntity>;
}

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
      model.skillSubGroup != sm.skillSubGroup ||
      model.level != sm.level)
      AppContext.navigate("/SkillMatrix?" + getSearchFromModel(model), { replace: true });
  }, [model.user, model.skillGroup, model.skillSubGroup, model.level]);

  const userSkills = useAPI(signal => Finder.getResultTable({
    queryName: UserSkillEntity,
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: UserSkillEntity.token(a => a.user) },
      { token: UserSkillEntity.token(a => a.skillSubGroup) },
      { token: UserSkillEntity.token(a => a.skillSubGroup.name) },
      { token: UserSkillEntity.token(a => a.skillSubGroup.description) },
      { token: UserSkillEntity.token(a => a.skillSubGroup.group) },
      { token: UserSkillEntity.token(a => a.title) },
      { token: UserSkillEntity.token(a => a.level) },
    ],
  }).then(resut => resut.rows.map<UserSkillInfo>(r => ({
    user: r.columns[0],
    skillSubGroup: r.columns[1],
    skillSubGroupName: r.columns[2],
    skillSubGroupDescription: r.columns[3],
    skillGroup: r.columns[4],
    title: r.columns[5],
    level: r.columns[6],
    userSkill: r.entity as Lite<UserSkillEntity>
  }))), [refreshCount], { avoidReset: true });

  if (userSkills == undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  var skills = userSkills.filter(s => model.user ? is(s.user, model.user) : true &&
    model.skillGroup ? is(s.skillGroup, model.skillGroup) : true &&
      model.skillSubGroup ? is(s.skillSubGroup, model.skillSubGroup) : true &&
    model.level ? s.level == model.level : true &&
      model.title ? s.title.toLowerCase().contains(model.title.toLowerCase()) : true).orderBy(s => s.skillGroup);

  var skillGroups = skills.groupBy(s => getToString(s.skillGroup));

  const gradient = new Gradient([
    {
      value: 0, color: Color.parse("#e8f8ff")},
    { value: 1, color: Color.parse("#0803a1") }
  ]);

  return (
    <div>
      <div>
        <h3 className="my-2" style={{ color: "#373a3c" }}>{UserSkillMessage.SkillMatrix.niceToString()}</h3>
      </div>
      <div className="row ">
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.user)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.skillGroup)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.skillSubGroup)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <ValueLine ctx={ctx.subCtx(m => m.level)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <ValueLine ctx={ctx.subCtx(m => m.title)} onChange={forceUpdate} />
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
                  colSpan={sg.elements.groupBy(ge => ge.skillSubGroupName).length}>
                  <span style={{ whiteSpace: "pre" }}>{sg.key}</span>
                </th>)}
              </tr>
              <tr className="table-primary">
                {skillGroups?.flatMap(g => g.elements.groupBy(ge => ge.skillSubGroupName).map(ssg => <th
                  key={ssg.key} style={{ maxWidth: '150px!important' }} scope="col">
                  <span style={{ whiteSpace: "pre" }} title={ssg.elements.first().skillSubGroupDescription ?? ""}>{ssg.key}</span>
                </th>))}
              </tr>
            </thead>
            <tbody>
              {skills.groupBy(s => s.user.id).map(ug => {
                var user = ug.elements.first().user;
                return (
                  <tr key={user.id}>
                    <td><div className="d-flex align-items-center"><SmallProfilePhoto user={user} className="me-2" />{getToString(user)}</div></td>
                    {skillGroups?.flatMap(sg => sg.elements.groupBy(sge => sge.skillSubGroupName).map(ssg => <td key={ssg.key} scope="col">
                      <span>{ug.elements.filter(s => getToString(s.skillGroup) == sg.key &&
                        s.skillSubGroupName == ssg.key).map(s => <div key={s.userSkill.id} title={SkillLevel.niceToString(s.level)} style={{ whiteSpace: 'nowrap'} }>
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

function getModelFromSearch(search: string): SkillMatrixModel {

  var p = QueryString.parse(search);

  var model = SkillMatrixModel.New({
    user: p.user ? (parseLite(p.user) as Lite<UserEntity>) : undefined,
    skillGroup: p.skillGroup ? (parseLite(p.skillGroup) as Lite<SkillGroupEntity>) : undefined,
    skillSubGroup: p.skillSubGroup ? (parseLite(p.skillSubGroup) as Lite<SkillSubGroupEntity>) : undefined,
    level: p.level ? p.level as SkillLevel: undefined
  });

  return model;
}

function getSearchFromModel(model: SkillMatrixModel): string {
  return QueryString.stringify({
    user: model.user ? liteKey(model.user) : undefined,
    skillGroup: model.skillGroup ? liteKey(model.skillGroup) : undefined,
    skillSubGroup: model.skillSubGroup ? liteKey(model.skillSubGroup) : undefined,
    level: model.level
  });
}
