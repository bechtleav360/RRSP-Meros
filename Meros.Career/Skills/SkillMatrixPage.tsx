import * as React from 'react'
import { useLocation } from 'react-router'
import { DropdownButton, Dropdown } from 'react-bootstrap'
import { TypeContext, AutoLine, EntityLine, CheckboxLine, EntityStrip } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { UserEntity, UserState } from '@extensions/Signum.Authorization/Signum.Authorization'
import { EntityControlMessage, getToString, is, JavascriptMessage, Lite, liteKey, parseLite, SearchMessage, toLite, toMList } from '@framework/Signum.Entities'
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
  CareerPathEntity, CareerPathMode, ExperienceEntity, TrainingEntity, UserTrainingEntity, SkillEntity, SkillGroupEntity,
  SkillLiteModel, SkillMatrixModel, UserCareerMixin, UserSkillEntity, UserSkillMessage,
  UserCertificateEntity
} from '../Meros.Career'
import { FilterOption, QueryToken, filterOperations } from '@framework/FindOptions'
import { EntityLink } from '@framework/Search'
import "./SkillMatrix.css"
import { SkillClient } from '../SkillClient'
import { SkillLevelTooltip, SkillLevelLine, SkillLevel } from './SkillLevel'
import { SalaryRangeRenderer } from '../CareerClient'
import { QueryTokenString } from '@framework/Reflection'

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
      !is(model.careerPath, sm.careerPath) ||
      model.careerPathMode != sm.careerPathMode ||
      model.includeGeneralSkills != sm.includeGeneralSkills ||
      !is(model.user, sm.user) ||
      model.skills.length != sm.skills.length)
      AppContext.navigate("/SkillMatrix?" + getSearchFromModel(model), { replace: true });
  }, [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length, model.includeGeneralSkills,]);

  const careerPathForSkills = (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlySkills") ? model.careerPath : undefined;
  const careerPathForUsers = (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlyUsers") ? model.careerPath : undefined;

  const careerPathForSkillsEntity = Navigator.useFetchInState(careerPathForSkills);

  const skills = useAPI(signal => {
    if (model.skills.length > 0)
      return model.skills.map(a => a.element);

    if (careerPathForSkills)
      return careerPathForSkillsEntity?.specificSkills.map(a => a.element.skill) ?? [];

    return null;
  }, [refreshCount, careerPathForSkills, careerPathForSkillsEntity, model.skills.length, model.includeGeneralSkills], { avoidReset: true });

  const generalSkills = useAPI(() => Finder.fetchLites({
    queryName: SkillEntity,
    filterOptions: [
      { token: SkillEntity.token(a => a.entity.isGeneral), value: true },
    ],
    orderOptions: [
      { token: SkillEntity.token(a => a.entity.order), orderType: "Ascending" },
    ],
  }), []);

  function filterSkill(skillToken: QueryTokenString<SkillEntity>): FilterOption {
    
    return {
      groupOperation: "Or",
      filters: [
        model.includeGeneralSkills ? { token: skillToken.append(s => s.isGeneral), value: true } : null,
        model.skills.length > 0 ? { token: skillToken, operation: "IsIn", value: model.skills.map(a => a.element) } : 
          careerPathForSkills ? { token: skillToken.expression<CareerPathEntity[]>("CareerPaths").any(), value: model.careerPath } :
            model.user ? undefined : { token: skillToken, value: null }  //To avoid showing all the skills x all the users
      ]
    };
  }

  function filterUser(userToken: QueryTokenString<UserEntity>): FilterOption | null {

    if (model.user)
      return { token: userToken, value: model.user };

    return {
      groupOperation: "And",
      filters: [
        careerPathForUsers ? { token: userToken.mixin(UserCareerMixin).append(um => um.careerPath), value: careerPathForUsers } : null,
        ...(model.onlyActiveUsers ? SkillMatrixOptions.filterActiveUsers(userToken) : [])
      ]
    };
  }

  const experience = useAPI(signal => Finder.getResultTableTyped({
    queryName: ExperienceEntity,
    filterOptions: [
      filterUser(ExperienceEntity.token(a => a.user.entity!)),
      filterSkill(ExperienceEntity.token(a => a.entity.usedSkills).element().append(a=>a.skill))
    ]
  }, {
    user: ExperienceEntity.token(a => a.user),
    skill: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a=>a.skill),
    experience: ExperienceEntity.token(a => a.entity),
  }), [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length, model.includeGeneralSkills], { avoidReset: true });

  const trining = useAPI(signal => Finder.getResultTableTyped({
    queryName: UserTrainingEntity,
    filterOptions: [
      filterUser(UserTrainingEntity.token(a => a.user.entity!)),
      filterSkill(UserTrainingEntity.token(a => a.entity.training.entity?.skillLevels!).element().append(a => a.skill))
    ]
  }, {
    user: UserTrainingEntity.token(a => a.user),
    skill: UserTrainingEntity.token(a => a.entity.training.entity?.skillLevels!).element().append(a => a.skill),
    userTraining: UserTrainingEntity.token(a => a.entity),
    type: UserTrainingEntity.token(a => a.entity.training.entity?.type),
  }), [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length, model.includeGeneralSkills], { avoidReset: true });

  const certificate = useAPI(signal => Finder.getResultTableTyped({
    queryName: UserCertificateEntity,
    filterOptions: [
      filterUser(UserCertificateEntity.token(a => a.user.entity!)),
      filterSkill(UserCertificateEntity.token(a => a.entity.certificate.entity?.skillLevels!).element().append(a => a.skill))
    ]
  }, {
    user: UserCertificateEntity.token(a => a.user),
    skill: UserCertificateEntity.token(a => a.entity.certificate.entity?.skillLevels!).element().append(a => a.skill),
    userCertificate: UserCertificateEntity.token(a => a.entity),
  }), [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length, model.includeGeneralSkills], { avoidReset: true });

  const users = useAPI(signal =>
    Finder.getResultTableTyped({
      queryName: UserEntity,
      filterOptions: [
        filterUser(UserEntity.token(e => e.entity)),
      ],
    }, {
      user: UserEntity.token(a => a.entity),
      encryptedUserKey: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedUserKey),
      encryptedSalaryRange: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedSalaryRange),

    }),
    [refreshCount, careerPathForUsers, model.user, model.onlyActiveUsers], { avoidReset: true });

  const userSkills = useAPI(signal => Finder.getResultTableTyped({
    queryName: UserSkillEntity,
    filterOptions: [
      filterUser(UserSkillEntity.token(a => a.user.entity!)),
      filterSkill(UserSkillEntity.token(a => a.skill))
    ]
  }, {
    user: UserSkillEntity.token(a => a.user),
    encryptedUserKey: UserSkillEntity.token(a => a.user).mixin(UserCareerMixin).append(a => a.encryptedUserKey),
    encryptedSalaryRange: UserSkillEntity.token(a => a.user).mixin(UserCareerMixin).append(a => a.encryptedSalaryRange),

    skill: UserSkillEntity.token(a => a.skill),
    interest: UserSkillEntity.token(a => a.entity.interestFromTalent),
    skillLevel: UserSkillEntity.token(a => a.skillLevel),
    userSkill: UserSkillEntity.token(a => a.entity),
  }), [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length, model.includeGeneralSkills], { avoidReset: true });



  var finalSkills = [
    ...(model.includeGeneralSkills ? generalSkills : undefined) ?? [],
    ...(model.skills.length == 0 && careerPathForSkills == null ? userSkills?.map(a => a.skill).distinctBy(a => a.id as string) : skills) ?? []
  ].distinctBy(a => a.id as string);

  var finalUsers = model.user == null && careerPathForUsers == null ? userSkills?.map(a => ({
    user: a.user,
    encryptedSalaryRange: a.encryptedSalaryRange,
    encryptedUserKey: a.encryptedUserKey,
  })).distinctBy(a => a.user.id as string) : users;

  const learningByUser = trining?.groupToObject(a => a.user.id as string);
  const certificateByUser = certificate?.groupToObject(a => a.user.id as string);
  const experienceByUser = experience?.groupToObject(a => a.user.id as string);
  const skillByUser = userSkills?.groupToObject(a => a.user.id as string);

  const skillGroupsMap = careerPathForSkillsEntity?.specificSkills.toMap(a => a.element.skill.id!, a => a.element.group);

  const practice = Finder.useInDB(model.careerPath, CareerPathEntity.token(a => a.relatedToPractice));

  return (
    <div>
      <div>
        <h3 className="my-2" style={{ color: "#373a3c" }}>{UserSkillMessage.SkillMatrix.niceToString()}</h3>
      </div>
      <div className="row ">
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(m => m.careerPath)} onChange={forceUpdate}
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
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(m => m.user)} onChange={forceUpdate} helpText={<CheckboxLine ctx={ctx.subCtx(a => a.onlyActiveUsers)} inlineCheckbox onChange={forceUpdate} />} />
        </div>
        <div className="col-sm-3">
          <EntityStrip ctx={ctx.subCtx(m => m.skills)} onChange={forceUpdate} helpText={<CheckboxLine ctx={ctx.subCtx(a => a.includeGeneralSkills)} inlineCheckbox onChange={forceUpdate} />} />
        </div>
        <div className="col-sm-3">
          <button className="btn btn-primary my-3" onClick={refresh}>
            <FontAwesomeIcon icon="refresh" /> {SearchMessage.Refresh.niceToString()}
          </button>
        </div>
      </div>
      <div className={classes("mt-3")} >
        <table className="table table-bordered" style={{ width: "initial" }}>
          <thead className="align-middle text-center" style={{ position: 'sticky', top: -1 }}>
            {model.careerPath ? <>
              <tr className="table-primary" >

              <th style={{ minWidth: '250px' }} scope="col" rowSpan={2}>
                {UserEntity.nicePluralName()}
              </th>
              {
                finalSkills?.groupBy(sk => skillGroupsMap?.get(sk.id!), sg => sg?.id?.toString() ?? "none").map(sg => <th
                  key={sg.key?.id?.toString() ?? "none"}
                  style={{ minWidth: 150, maxWidth: '200px!important' }}
                  scope="col"
                  colSpan={sg.elements.length}>
                  <span style={{ whiteSpace: "pre" }}>{sg.key == null ? "..." : getToString(sg.key)}</span>
                </th>)
              }
              </tr>
              <tr className="table-primary">
                {
                  finalSkills?.groupBy(sk => skillGroupsMap?.get(sk.id!), sg => sg?.id?.toString() ?? "none").flatMap(sg => sg.elements).map(ssg => <th
                    key={ssg.id} style={{ maxWidth: '150px!important' }} scope="col">
                    <EntityLink lite={ssg} style={{ whiteSpace: "pre" }} />
                  </th>)
                }
              </tr>
            </> :
            <tr className="table-primary">
              {!model.careerPath && <th style={{ minWidth: '250px' }} scope="col" rowSpan={2}>
                {UserEntity.nicePluralName()}
              </th>}
              {finalSkills?.map(ssg => <th
                key={ssg.id} style={{ maxWidth: '150px!important' }} scope="col">
                <EntityLink lite={ssg} style={{ whiteSpace: "pre" }} />
              </th>)}
            </tr>
            }
          </thead>
          <tbody>
            {finalUsers?.map(a => {
              const u = a.user;
              const edu = learningByUser?.[u.id as string]?.groupToObject(a => a.skill.id as string);
              const cer = certificateByUser?.[u.id as string]?.groupToObject(a => a.skill.id as string);
              const exp = experienceByUser?.[u.id as string]?.groupToObject(a => a.skill.id as string);
              const ski = skillByUser?.[u.id as string]?.toObject(a => a.skill.id as string);

              return (
                <tr key={u.id}>
                  <td>
                    <div className="d-flex align-items-center">
                      <EntityLink lite={u} />
                    </div>
                    <small>
                      <SalaryRangeRenderer user={u} encryptedUserKey={{ value: a.encryptedUserKey }} encryptedSalaryRange={a.encryptedSalaryRange} />
                    </small>
                  </td>

                  {finalSkills?.map(skill => {
                    const edu2 = edu?.[skill.id as string];
                    const cer2 = cer?.[skill.id as string];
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
                            {ski2.skillLevel ? <SkillLevelTooltip level={ski2.skillLevel} skill={skill} practiceOrUser={practice ?? null} /> :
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
                        {cer2?.map(e => <EntityLink key={e.userCertificate.id} style={{ fontSize: "11px" }} lite={e.userCertificate} onNavigated={refresh} className="dark-transparent">{<FontAwesomeIcon icon="file-certificate" />} {Navigator.renderLite(e.userCertificate)}</EntityLink>)}
                        {edu2?.map(e => <EntityLink key={e.userTraining.id} style={{ fontSize: "11px" }} lite={e.userTraining} onNavigated={refresh} className="dark-transparent">{e.type == "Course" ? <FontAwesomeIcon icon="graduation-cap" /> : <FontAwesomeIcon icon="question-circle" />} {Navigator.renderLite(e.userTraining)}</EntityLink>)}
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
  export function filterActiveUsers(userToken: QueryTokenString<UserEntity>): FilterOption[] {
    return [
      { token: userToken.append(a => a.state), value: UserState.value("Active") },
    ];
  }
}

function getModelFromSearch(search: string): SkillMatrixModel {

  var p = QueryString.parse(search);

  var model = SkillMatrixModel.New({
    careerPath: p.careerPath ? (parseLite(p.careerPath) as Lite<CareerPathEntity>) : undefined,
    careerPathMode: p.careerPathMode as CareerPathMode || "UsersAndSkills",
    user: p.user ? parseLite(p.user) as Lite<UserEntity> : undefined,
    onlyActiveUsers: p.onlyActive == "false" ? false : true,
    skills: toMList(p.skills ? p.skills.split("|").map(part => parseLite(part) as Lite<SkillEntity>) : []),
    includeGeneralSkills: p.general == "false" ? false : true,
  });

  return model;
}

function getSearchFromModel(model: SkillMatrixModel): string {
  return QueryString.stringify({
    careerPath: model.careerPath ? liteKey(model.careerPath) : undefined,
    careerPathMode: model.careerPathMode == "UsersAndSkills" ? undefined : model.careerPathMode,
    user: model.user ? liteKey(model.user) : undefined,
    onlyActive: model.onlyActiveUsers ? undefined : false,
    skills: model.skills ? model.skills.map(sk => liteKey(sk.element)).join("|") : undefined,
    general: model.includeGeneralSkills ? undefined : false,
  });
}
