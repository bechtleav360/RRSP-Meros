import * as React from 'react'
import { useLocation } from 'react-router'
import { DropdownButton, Dropdown } from 'react-bootstrap'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { UserEntity, UserState } from '@extensions/Signum.Authorization/Signum.Authorization'
import { EntityControlMessage, getToString, is, JavascriptMessage, Lite, liteKey, parseLite, SearchMessage, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { classes } from '@framework/Globals'
import * as AppContext from '@framework/AppContext'
import { QueryString } from '@framework/QueryString'
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto'
import { Color, Gradient } from '@framework/Basics/Color'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  CareerPathEntity, CareerPathMode, ExperienceEntity, LearningEntity, SkillEntity, SkillGroupEntity,
  SkillLiteModel, SkillMatrixModel, UserCareerMixin, UserSkillEntity, UserSkillMessage
} from '../Meros.Career'
import { FilterOption, filterOperations } from '@framework/FindOptions'
import { EntityLink } from '@framework/Search'
import "./SkillMatrix.css"
import { SkillClient } from '../SkillClient'
import { StarLevelLine, StarLevelRating } from './StarLevel'
import { PositionRenderer } from '../CareerClient'

export default function SkillMatrixPage(): React.JSX.Element {

  const forceUpdate = useForceUpdate();
  const [refreshCount, setRefreshCount] = React.useState(0);
  const location = useLocation();
  var model = React.useMemo(() => {
    var m = getModelFromSearch(location.search);
    return m;
  }, []);

  function refresh() {
    setRefreshCount(a => a + 1)
  }

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  React.useEffect(() => {
    var sm = getModelFromSearch(location.search);
    if (
      !is(model.carrerPath, sm.carrerPath) ||
      model.careerPathMode != sm.careerPathMode ||
      !is(model.user, sm.user) ||
      !is(model.skillGroup, sm.skillGroup) ||
      !is(model.skill, sm.skill) ||
      model.level != sm.level)
      AppContext.navigate("/SkillMatrix?" + getSearchFromModel(model), { replace: true });
  }, [refreshCount, model.carrerPath, model.careerPathMode, model.user, model.skillGroup, model.skill, model.level]);

  const skills = useAPI(signal => {
    if (model.skill)
      return [model.skill];

    if (model.carrerPath && (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlySkills"))
      return Navigator.API.fetch(model.carrerPath)
        .then(a => a.specificSkills.map(a => a.element).filter(s => model.skillGroup == null || is(model.skillGroup, (s.model as SkillLiteModel).group)));

    if (model.skillGroup)
      return Finder.fetchLites({
        queryName: SkillEntity,
        filterOptions: [
          model.skillGroup && { token: SkillEntity.token(a => a.entity.group), value: model.skillGroup },
        ],
        orderOptions: [
          { token: SkillEntity.token(a => a.entity.group), orderType: "Ascending" },
        ],
      });
    return null;
  }, [refreshCount, model.carrerPath, model.careerPathMode, model.skill, model.skillGroup], { avoidReset: true });

  const experience = useAPI(signal => Finder.getResultTableTyped({
    queryName: ExperienceEntity,
    filterOptions: [
      model.carrerPath && (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlyUsers") ? { token: ExperienceEntity.token(a => a.user.entity).mixin(UserCareerMixin).append(um => um.carrerPath), value: model.carrerPath } : null,
      model.carrerPath && (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlySkills") ? { token: ExperienceEntity.token(a => a.entity.usedSkills).any().expression<CareerPathEntity[]>("CarrerPaths").any(), value: model.carrerPath } : null,
      model.user && { token: ExperienceEntity.token(a => a.user), value: model.user },
      model.skill && { token: ExperienceEntity.token(a => a.entity.usedSkills).element(), value: model.skill },
      model.skillGroup && { token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.group), value: model.skillGroup },
    ]
  }, {
    user: ExperienceEntity.token(a => a.user),
    skill: ExperienceEntity.token(a => a.entity.usedSkills).element(),
    experience: ExperienceEntity.token(a => a.entity),
  }), [refreshCount, model.carrerPath, model.careerPathMode, model.user, model.skill, model.skillGroup], { avoidReset: true });

  const learning = useAPI(signal => Finder.getResultTableTyped({
    queryName: LearningEntity,
    filterOptions: [
      model.carrerPath && (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlyUsers") ? { token: LearningEntity.token(a => a.user.entity).mixin(UserCareerMixin).append(um => um.carrerPath), value: model.carrerPath } : null,
      model.carrerPath && (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlySkills") ? { token: LearningEntity.token(a => a.entity.skill).expression<CareerPathEntity[]>("CarrerPaths").any(), value: model.carrerPath } : null,
      model.user && { token: LearningEntity.token(a => a.user), value: model.user },
      model.skill && { token: LearningEntity.token(a => a.skill), value: model.skill },
      model.skillGroup && { token: LearningEntity.token(a => a.skill.entity!.group), value: model.skillGroup },
    ]
  }, {
    user: LearningEntity.token(a => a.user),
    skill: LearningEntity.token(a => a.skill),
    learning: LearningEntity.token(a => a.entity),
  }), [refreshCount, model.carrerPath, model.careerPathMode, model.user, model.skill, model.skillGroup], { avoidReset: true });

  const users = useAPI(signal => 
    (model.user || model.carrerPath && (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlyUsers")) ?
      Finder.getResultTableTyped({
        queryName: UserEntity,
        filterOptions: [
          model.user ? { token: UserEntity.token(a => a.entity), value: model.user } :
          model.carrerPath && (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlyUsers") ? { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(um => um.carrerPath), value: model.carrerPath } : null,
          ...SkillMatrixOptions.filterActiveUsers
        ],
      }, {
        user: UserEntity.token(a => a.entity),
        encryptedUserKey: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedUserKey),
        encryptedPosition: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedPosition),

      }) : null,
    [refreshCount, model.user, model.carrerPath], { avoidReset: true });

  const userSkills = useAPI(signal => Finder.getResultTableTyped({
    queryName: UserSkillEntity,
    filterOptions: [
      model.carrerPath && (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlyUsers") ? { token: UserSkillEntity.token(a => a.user.entity).mixin(UserCareerMixin).append(um => um.carrerPath), value: model.carrerPath } : null,
      model.carrerPath && (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlySkills") ? { token: UserSkillEntity.token(a => a.skill).expression<CareerPathEntity[]>("CarrerPaths").any(), value: model.carrerPath } : null,
      model.user && { token: UserSkillEntity.token(a => a.user), value: model.user },
      model.skill && { token: UserSkillEntity.token(a => a.skill), value: model.skill },
      model.skillGroup && { token: UserSkillEntity.token(a => a.skill.group), value: model.skillGroup },
      model.level == null ? null : { token: UserSkillEntity.token(a => a.skillLevel), value: model.level },
    ]
  }, {
    user: UserSkillEntity.token(a => a.user),
    encryptedUserKey: UserSkillEntity.token(a => a.user).mixin(UserCareerMixin).append(a => a.encryptedUserKey),
    encryptedPosition: UserSkillEntity.token(a => a.user).mixin(UserCareerMixin).append(a => a.encryptedPosition),

    skill: UserSkillEntity.token(a => a.skill),
    interest: UserSkillEntity.token(a => a.entity.interestFromTalent),
    skillLevel: UserSkillEntity.token(a => a.skillLevel),
    userSkill: UserSkillEntity.token(a => a.entity),
  }), [refreshCount, model.carrerPath, model.careerPathMode, model.user, model.skill, model.skillGroup, model.level], { avoidReset: true });

  var finalSkills = skills === null ? userSkills?.map(a => a.skill).distinctBy(a => a.id as string) : skills;
  var finalUsers = users === null ? userSkills?.map(a => ({
    user: a.user,
    encryptedPosition: a.encryptedPosition,
    encryptedUserKey: a.encryptedUserKey,
  })).distinctBy(a => a.user.id as string) : users;

  const learningByUser = learning?.groupToObject(a => a.user.id as string);
  const experienceByUser = experience?.groupToObject(a => a.user.id as string);
  const skillByUser = userSkills?.groupToObject(a => a.user.id as string);

  return (
    <div>
      <div>
        <h3 className="my-2" style={{ color: "#373a3c" }}>{UserSkillMessage.SkillMatrix.niceToString()}</h3>
      </div>
      <div className="row ">
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.carrerPath)} onChange={forceUpdate}
            helpText={
              <>
                <div className="d-flex">
                  <DropdownButton id={ctx.getUniqueId("sortCombo")} variant="" size="sm" style={{ margin: "-4px", marginLeft: "auto", height: "22px" }} title={CareerPathMode.niceToString(model.careerPathMode)}>
                    {CareerPathMode.values().map(pm => <Dropdown.Item key={pm}
                      active={pm == model.careerPathMode}
                      onClick={() => {
                        model.careerPathMode = pm;
                        forceUpdate();
                      }}>{CareerPathMode.niceToString(pm)}</Dropdown.Item>)}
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
          <StarLevelLine ctx={ctx.subCtx(m => m.level)} skillEntity={undefined} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <button className="btn btn-primary my-3" onClick={refresh}>
            <FontAwesomeIcon icon="refresh" /> {SearchMessage.Refresh.niceToString()}
          </button>
        </div>
      </div>
      <div className={classes("mt-3")} >
        <table className="table table-bordered" style={{ width: "initial" }}>
          <thead className="align-middle text-center" style={{ position: 'sticky', top: 55 }}>
            <tr className="table-primary" >

              <th style={{ minWidth: '250px' }} scope="col" rowSpan={2}>
                {UserEntity.nicePluralName()}
              </th>
              {model.carrerPath ?
                <th
                  style={{ minWidth: 150, maxWidth: '200px!important' }}
                  scope="col"
                  colSpan={finalSkills?.length ?? 0}>
                  <span style={{ whiteSpace: "pre" }}>{getToString(model.carrerPath)}</span>
                </th> :
                finalSkills?.map(sg => (sg.model as SkillLiteModel)).groupBy(m => m.group.id).map(sg => <th
                  key={sg.key}
                  style={{ minWidth: 150, maxWidth: '200px!important' }}
                  scope="col"
                  colSpan={sg.elements.length}>
                  <EntityLink lite={sg.elements.first().group} style={{ whiteSpace: "pre" }} />
                </th>)}
            </tr>
            <tr className="table-primary">
              {finalSkills?.map(ssg => <th
                key={ssg.id} style={{ maxWidth: '150px!important' }} scope="col">
                <EntityLink lite={ssg} style={{ whiteSpace: "pre" }} />
              </th>)}
            </tr>
          </thead>
          <tbody>
            {finalUsers?.map(a => {
              const u = a.user;
              const edu = learningByUser?.[u.id as string]?.groupToObject(a => a.skill.id as string);
              const exp = experienceByUser?.[u.id as string]?.groupToObject(a => a.skill.id as string);
              const ski = skillByUser?.[u.id as string]?.toObject(a => a.skill.id as string);

              return (
                <tr key={u.id}>
                  <td>
                    <div className="d-flex align-items-center">
                      <EntityLink lite={u} />
                    </div>
                    <small>
                     <PositionRenderer user={u} encryptedUserKey={{ value: a.encryptedUserKey }} encryptedPosition={a.encryptedPosition} />
                    </small>
                  </td>

                  {finalSkills?.map(skill => {
                    const edu2 = edu?.[skill.id as string];
                    const exp2 = exp?.[skill.id as string];
                    const ski2 = ski?.[skill.id as string];

                    return (
                      <td key={skill.id} scope="col" >
                        {ski2 ?
                          <a href="#" className="level-link" title={UserSkillEntity.nicePropertyName(a => a.skillLevel) + " " + ski2.skillLevel}
                            onClick={async e => {
                              e.preventDefault();
                              await Navigator.view(ski2.userSkill);
                              refresh();
                            }}>
                            <FontAwesomeIcon className="me-1" opacity={ski2.interest == null ? 0 : undefined}
                              icon={ski2.interest == "High" ? "arrow-circle-up" : ski2.interest == "Low" ? "arrow-circle-down" : "circle"}
                            />
                            {ski2.skillLevel ? <StarLevelRating level={ski2.skillLevel} /> :
                              ski2.userSkill ? <span className="text-danger">Not set</span> : null
                            }
                          </a> :
                          <a href="#" className={classes("level-link", edu2?.length || exp2?.length ? "text-danger" : "skill-shy")} onClick={async e => {
                            e.preventDefault();

                            await Navigator.view(UserSkillEntity.New({
                              user: u,
                              skill: await Navigator.API.fetch(skill),
                            }));

                            refresh();
                          }}>
                            <FontAwesomeIcon className="me-1" icon="plus" />
                            {EntityControlMessage.Create.niceToString()}
                          </a>
                        }
                        {edu2?.map(e => <EntityLink key={e.learning.id} style={{ fontSize: "11px"}} lite={e.learning} onNavigated={refresh} className="dark-transparent"><FontAwesomeIcon icon="graduation-cap" /> {Navigator.renderLite(e.learning)}</EntityLink>)}
                        {exp2?.map(e => <EntityLink key={e.experience.id} style={{ fontSize: "11px" }} lite={e.experience} onNavigated={refresh} className="dark-transparent"><FontAwesomeIcon icon="tools" /> {Navigator.renderLite(e.experience)}</EntityLink>)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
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
    carrerPath: p.carrerPath ? (parseLite(p.carrerPath) as Lite<CareerPathEntity>) : undefined,
    careerPathMode: p.careerPathMode as CareerPathMode || "UsersAndSkills",
    skillGroup: p.skillGroup ? (parseLite(p.skillGroup) as Lite<SkillGroupEntity>) : undefined,
    skill: p.skill ? (parseLite(p.skill) as Lite<SkillEntity>) : undefined,
    level: p.level ? parseInt(p.level)  : undefined
  });

  return model;
}

function getSearchFromModel(model: SkillMatrixModel): string {
  return QueryString.stringify({
    carrerPath: model.carrerPath ? liteKey(model.carrerPath) : undefined,
    careerPathMode: model.careerPathMode == "UsersAndSkills" ? undefined : model.careerPathMode,
    user: model.user ? liteKey(model.user) : undefined,
    skillGroup: model.skillGroup ? liteKey(model.skillGroup) : undefined,
    skill: model.skill ? liteKey(model.skill) : undefined,
    level: model.level
  });
}
