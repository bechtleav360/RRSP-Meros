import * as React from 'react'
import { useLocation } from 'react-router'
import { DropdownButton, Dropdown } from 'react-bootstrap'
import {
  EntityCombo,
  TypeContext, EntityLine, CheckboxLine, EntityStrip } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { UserEntity, UserState } from '@extensions/Signum.Authorization/Signum.Authorization'
import { EntityControlMessage, getToString, is, Lite, liteKey, parseLite, SearchMessage, toLite, toMList } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { classes } from '@framework/Globals'
import * as AppContext from '@framework/AppContext'
import { QueryString } from '@framework/QueryString'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  CareerPathEntity, CareerPathMode, CareerSkillGroupEntity, CareerSkillGroupType, ExperienceEntity, UserTrainingEntity, SkillEntity,
  SkillMatrixModel, UserCareerMixin, UserSkillEntity, UserSkillMessage,
  UserCertificateEntity
} from '../Meros.Career'
import { FilterOption } from '@framework/FindOptions'
import { EntityLink } from '@framework/Search'
import "./SkillMatrix.css"
import { SkillLevelTooltip, SkillLevelTooltip3Way } from './SkillLevel'
import { QueryTokenString } from '@framework/Reflection'
import { LinkButton } from '@framework/Basics/LinkButton';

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
      !is(model.user, sm.user) ||
      model.skills.length != sm.skills.length)
      AppContext.navigate("/SkillMatrix?" + getSearchFromModel(model), { replace: true });
  }, [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length]);

  const careerPathForSkills = (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlySkills") ? model.careerPath : undefined;
  const careerPathForUsers = (model.careerPathMode == "UsersAndSkills" || model.careerPathMode == "OnlyUsers") ? model.careerPath : undefined;

  const careerPathForSkillsEntity = Navigator.useFetchInState(careerPathForSkills);

  const skills = useAPI(signal => {
    if (model.skills.length > 0)
      return model.skills.map(a => a.element);

    if (careerPathForSkills)
      return careerPathForSkillsEntity?.skillGroups
        .filter(g => g.element.type != "Specialization" || is(g.element, model.skillGroup))
        .flatMap(a => a.element.skills).map(mle => mle.element) ?? [];

    return null;
  }, [refreshCount, careerPathForSkills, careerPathForSkillsEntity, model.skillGroup, model.skills.length], { avoidReset: true });

  function filterSkill(skillToken: QueryTokenString<SkillEntity>): FilterOption {

    if (model.skills.length > 0)
      return { token: skillToken, operation: "IsIn", value: model.skills.map(a => a.element) };

    if (careerPathForSkills) {
      if (model.skillGroup) {
        var any = skillToken.expression<CareerSkillGroupEntity[]>("CareerSkillGroup").any();
        return {
          groupOperation: "And",
          token: any,
          filters: [
            { token: any.append(a => a.careerPath), value: careerPathForSkills },
            {
              groupOperation: "Or",
              filters: [
                { token: any.append(a => a.type), operation: "DistinctTo", value: CareerSkillGroupType.value("Specialization") },
                { token: any, value: model.skillGroup }
              ]
            }
            ,
          ]
        };
      } else {
        return {
          token: skillToken.expression<CareerSkillGroupEntity[]>("CareerSkillGroup").any().append(a => a.careerPath),
          value: careerPathForSkills
        };
      }
    } 
 
    if (model.user)
      return { token: skillToken, operation: "DistinctTo", value: null };

    return { token: skillToken, value: null }  //To avoid showing all the skills x all the users
  }

  function filterUser(userToken: QueryTokenString<UserEntity>): FilterOption | null {

    if (model.user)
      return { token: userToken, value: model.user };

    return {
      groupOperation: "And",
      filters: [
        careerPathForUsers && model.skillGroup ? { token: userToken.mixin(UserCareerMixin).append(um => um.careerPaths).any().append(a => a.skillGroup), value: model.skillGroup } :
          careerPathForUsers ? { token: userToken.mixin(UserCareerMixin).append(um => um.careerPaths).any().append(a => a.careerPath), value: careerPathForUsers } : null,
        ...(model.onlyActiveUsers ? SkillMatrixOptions.filterActiveUsers(userToken) : [])
      ]
    };
  }

  const experience = useAPI(signal => Finder.getResultTableTyped({
    queryName: ExperienceEntity,
    filterOptions: [
      filterUser(ExperienceEntity.token(a => a.user.entity!)),
      filterSkill(ExperienceEntity.token(a => a.entity.usedSkills).element()),
      { token: ExperienceEntity.token(a => a.entity.usedSkills).element(), operation: "DistinctTo", value: null }
    ]
  }, {
    user: ExperienceEntity.token(a => a.user),
    skill: ExperienceEntity.token(a => a.entity.usedSkills).element(),
    experience: ExperienceEntity.token(a => a.entity),
  }), [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length], { avoidReset: true });

  const trining = useAPI(signal => Finder.getResultTableTyped({
    queryName: UserTrainingEntity,
    filterOptions: [
      filterUser(UserTrainingEntity.token(a => a.user.entity!)),
      filterSkill(UserTrainingEntity.token(a => a.entity.training.entity?.skillLevels!).element().append(a => a.skill)),
      { token: UserTrainingEntity.token(a => a.entity.training.entity?.skillLevels!).element().append(a => a.skill), operation: "DistinctTo", value: null }
    ]
  }, {
    user: UserTrainingEntity.token(a => a.user),
    skill: UserTrainingEntity.token(a => a.entity.training.entity?.skillLevels!).element().append(a => a.skill),
    userTraining: UserTrainingEntity.token(a => a.entity),
    type: UserTrainingEntity.token(a => a.entity.training.entity?.type),
  }), [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length], { avoidReset: true });

  const certificate = useAPI(signal => Finder.getResultTableTyped({
    queryName: UserCertificateEntity,
    filterOptions: [
      filterUser(UserCertificateEntity.token(a => a.user.entity!)),
      filterSkill(UserCertificateEntity.token(a => a.entity.certificate.entity?.skillLevels!).element().append(a => a.skill)),
      { token: UserCertificateEntity.token(a => a.entity.certificate.entity?.skillLevels!).element().append(a => a.skill), operation: "DistinctTo", value: null }
    ]
  }, {
    user: UserCertificateEntity.token(a => a.user),
    skill: UserCertificateEntity.token(a => a.entity.certificate.entity?.skillLevels!).element().append(a => a.skill),
    userCertificate: UserCertificateEntity.token(a => a.entity),
  }), [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length], { avoidReset: true });

  const users = useAPI(signal =>
    Finder.getResultTableTyped({
      queryName: UserEntity,
      filterOptions: [
        filterUser(UserEntity.token(e => e.entity)),
      ],
    }, {
      user: UserEntity.token(a => a.entity),
    }),
    [refreshCount, careerPathForUsers, model.user, model.onlyActiveUsers], { avoidReset: true });

  const userSkills = useAPI(signal => Finder.fetchEntities({
    queryName: UserSkillEntity,
    filterOptions: [
      filterUser(UserSkillEntity.token(a => a.user.entity!)),
      filterSkill(UserSkillEntity.token(a => a.skill))
    ]
  }), [refreshCount, model.careerPath, model.careerPathMode, model.user, model.onlyActiveUsers, model.skills.length], { avoidReset: true });



  var finalSkills = [
    ...(model.skills.length == 0 && careerPathForSkills == null ? userSkills?.map(a => toLite(a.skill)).distinctBy(a => a.id as string) : skills) ?? []
  ].distinctBy(a => a.id as string);

  var finalUsers = model.user == null && careerPathForUsers == null ? userSkills?.map(a => ({
    user: a.user,
  })).distinctBy(a => a.user.id as string) : users;

  const learningByUser = trining?.groupToObject(a => a.user.id as string);
  const certificateByUser = certificate?.groupToObject(a => a.user.id as string);
  const experienceByUser = experience?.groupToObject(a => a.user.id as string);
  const skillByUser = userSkills?.groupToObject(a => a.user.id as string);

  const skillGroupsMap = careerPathForSkillsEntity?.skillGroups
    .flatMap(sg => sg.element.skills.map(s => ({ s: s.element, sg: sg.element })))
    .toMap(a => a.s.id!, a => a.sg);
   
  return (
    <div>
      <div>
        <h3 className="my-2" style={{ color: "#373a3c" }}>{UserSkillMessage.SkillMatrix.niceToString()}</h3>
      </div>
      <div className="row ">
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.careerPath)} onChange={() => { model.skillGroup = null; forceUpdate(); }}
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
          <EntityCombo ctx={ctx.subCtx(m => m.skillGroup)} onChange={forceUpdate} findOptions={{
            queryName: CareerSkillGroupEntity,
            filterOptions: [{ token: CareerSkillGroupEntity.token(a => a.careerPath), value: model.careerPath }]  
          }} />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.user)} onChange={forceUpdate} helpText={<CheckboxLine ctx={ctx.subCtx(a => a.onlyActiveUsers)} inlineCheckbox onChange={forceUpdate} />} />
        </div>
        <div className="col-sm-4">
          <EntityStrip ctx={ctx.subCtx(m => m.skills)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <button className="btn btn-primary my-3" onClick={refresh}>
            <FontAwesomeIcon icon="refresh" /> {SearchMessage.Refresh.niceToString()}
          </button>
        </div>
      </div>
      <div className={classes("mt-3")} >
        <table className="table table-bordered" style={{ width: "initial" }}>
          <thead className="align-middle text-center" style={{ position: 'sticky', top: -1 }}>
            {model.careerPath ? <>
              <tr>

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
              <tr>
                {
                  finalSkills?.groupBy(sk => skillGroupsMap?.get(sk.id!), sg => sg?.id?.toString() ?? "none").flatMap(sg => sg.elements).map(ssg => <th
                    key={ssg.id} style={{ maxWidth: '150px!important' }} scope="col">
                    <EntityLink lite={ssg} style={{ whiteSpace: "pre" }} />
                  </th>)
                }
              </tr>
            </> :
              <tr>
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
                  </td>

                  {finalSkills?.map(skill => {
                    const edu2 = edu?.[skill.id as string];
                    const cer2 = cer?.[skill.id as string];
                    const exp2 = exp?.[skill.id as string];
                    const ski2 = ski?.[skill.id as string];

                    return (
                      <td key={skill.id} scope="col" >
                        {ski2 ?
                          <LinkButton className="level-link-matrix" title={UserSkillEntity.nicePropertyName(a => a.skillLevel) + " " + ski2.skillLevel}
                            onClick={async e => {
                              await Navigator.view(ski2);
                              refresh();
                            }}>
                            <SkillLevelTooltip3Way userSkill={ski2} />
                            <FontAwesomeIcon className="me-1" opacity={ski2.interestFromTalent == null ? 0 : undefined}
                              icon={ski2.interestFromTalent == "High" ? "arrow-circle-up" : ski2.interestFromTalent == "Low" ? "arrow-circle-down" : "circle"}
                            />
                          </LinkButton> :
                          <LinkButton title="Add Skill" className={classes("level-link", edu2?.length || exp2?.length ? "text-danger" : "skill-shy")} onClick={async e => {

                            await Navigator.view(UserSkillEntity.New({
                              user: u,
                              skill: await Navigator.API.fetch(skill),
                            }));

                            refresh();
                          }}>
                            <FontAwesomeIcon className="me-1" icon="plus" />
                            {EntityControlMessage.Create.niceToString()}
                          </LinkButton>
                        }
                        {cer2?.map(e => <EntityLink key={e.userCertificate.id} style={{ fontSize: "11px" }} lite={e.userCertificate} onNavigated={refresh} className="dark-transparent">{<FontAwesomeIcon icon="file-certificate" />} {Navigator.renderLite(e.userCertificate)}</EntityLink>)}
                        {edu2?.map(e => <EntityLink key={e.userTraining.id} style={{ fontSize: "11px" }} lite={e.userTraining} onNavigated={refresh} className="dark-transparent">{e.type == "Course" ? <FontAwesomeIcon icon="graduation-cap" /> : <FontAwesomeIcon icon="question-circle" />} {Navigator.renderLite(e.userTraining)}</EntityLink>)}
                        {exp2?.slice(0, 3).map(e => <EntityLink key={e.experience.id} style={{ fontSize: "11px" }} lite={e.experience} onNavigated={refresh} className="dark-transparent"><FontAwesomeIcon icon="tools" /> {Navigator.renderLite(e.experience)}</EntityLink>)}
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
  });
}
