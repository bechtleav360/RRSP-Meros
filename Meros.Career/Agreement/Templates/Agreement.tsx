import React from "react";
import { AutoLine, EntityBaseController, EntityCheckboxList, EntityCombo, EntityRepeater, EntityTable, EnumLine, FormGroup, TypeContext } from "@framework/Lines";
import { AgreementEntity, AgreementMessage, AgreementModel, AgreementTargetEntity, AgreementTargetType, GroupStepEmbedded } from "../Meros.Career.Agreement";
import { getMixin, getToString, is, JavascriptMessage, Lite, liteKey, newMListElement, toLite, toMList } from "@framework/Signum.Entities";
import { EntityLink, FindOptions, SearchValue, SearchValueLine } from "../../../../Framework/Signum/React/Search";
import {
  CareerPathEntity, CareerSkillGroupEntity, CertificateEntity, SalaryRangeEntity, SkillLevelEmbedded, SkillEntity,
  SkillLiteModel, UserCareerMixin, UserSkillEntity, UserCareerPermission, CareerPathStepEntity, CareerPathStepLiteModel, 
  UserTrainingEntity, TrainingEntity
} from "../../Meros.Career";
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { useAPI, useForceUpdate, useVersion } from "../../../../Framework/Signum/React/Hooks";
import { SkillClient } from "../../SkillClient";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { clone, newLite } from "@framework/Reflection";
import AutoLineModal from "../../../../Framework/Signum/React/AutoLineModal";
import { classes } from "../../../../Framework/Signum/React/Globals";
import { SkillLevel, SkillLevelTooltip } from "../../Skills/SkillLevel";
import AgreementTarget from "./AgreementTarget";
import { CheckInEntity } from "../../CheckIns/Meros.Career.CheckIn";
import { RoleAssignmentEntity } from "../../Meros.Career";
import { AuthClient } from "@extensions/Signum.Authorization/AuthClient";
import { isPermissionAuthorized } from "@framework/AppContext";
import SalaryRange from "../../Career/SalaryRange";
import { LinkButton } from '@framework/Basics/LinkButton';

export default function Agreement(p: { ctx: TypeContext<AgreementEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();

  const user = useAPI(() => p.ctx.value.user === undefined ? Promise.resolve(undefined) : p.ctx.value.user === null ? Promise.resolve(null) : Navigator.API.fetch(p.ctx.value.user), [p.ctx.value.user], { avoidReset: true });

  const mixin = user && getMixin(user, UserCareerMixin);

  const [onlyBacklog, setOnlyBacklog] = React.useState(true);

  const model = React.useMemo(() => {
    var career = mixin?.careerPaths.firstOrNull()?.element.careerPath;
    return AgreementModel.New({
      career: career,
      groupSteps: mixin?.careerPaths.filter(a => is(a.element.careerPath, career))
        .map(a => newMListElement(GroupStepEmbedded.New({ 
          skillGroup: a.element.skillGroup, 
          step: a.element.step
        }))) ?? []
    });
  }, [user]);

  const [userVersion, updateUserVersion] = useVersion();


  const userSkills = useAPI(() => user == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: UserSkillEntity,
    filterOptions: [{ token: UserSkillEntity.token(us => us.user), value: user }]
  }), [user, userVersion], { avoidReset: true });

  const career = Navigator.useFetchInState(model.career, { avoidReset: true });

  const careerPathSteps = Finder.useFetchEntities({
    queryName: CareerPathStepEntity,
    filterOptions: [
      {
        token: CareerPathStepEntity.token(a => a.career), 
        value: career
      },
    ]
  });

  const skillLevelsMap = React.useMemo(() => careerPathSteps?.toMap(a => a.step, a => a.skillLevels.toMap(a => a.element.skill.id!, a => a.element)), [careerPathSteps]);

  const userSkillMap = userSkills?.toMap(s => s.skill.id!);

  const modelCtx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  function isDone(sle: SkillLevelEmbedded) {
    var us = userSkillMap?.get(sle.skill.id!);
    return us != null && us.skillLevel != null && us.skillLevel >= sle.level;
  }

  const skillToGroups = career?.skillGroups.flatMap(a => a.element.skills.map(mle => ({ skill: mle.element, group: toLite(a.element) }))).toMap(a => a.skill.id, a => a.group);
  const maxLevel = model.groupSteps.max(a => (a.element.step?.model as CareerPathStepLiteModel).step) ?? 1;

  const selectedSkillLevels = career?.skillGroups
    .flatMap(sg => {
     if (sg.element.isOptional)
      return sg.element.skills.map(a => ({ skill: a.element, level: skillLevelsMap?.get(maxLevel)?.get(a.element.id!) }));
      
      var gr = model.groupSteps.singleOrNull(g => is(g.element.skillGroup, sg.element));
      if (!gr)
        return [];

      return sg.element.skills.map(a => ({ skill: a.element, level: skillLevelsMap?.get((gr?.element.step?.model as CareerPathStepLiteModel)?.step)?.get(a.element.id!) }));
    })
    .toMap(a => a.skill.id);

  const skillsInOrder = [
    ...(selectedSkillLevels?.values().map(a=>a.skill) ?? []),
    ...(userSkills?.map(a => toLite(a.skill)) ?? [])
  ].distinctBy(a => a.id);



  const ctx = p.ctx?.subCtx({ formGroupStyle: 'Basic', readOnly: p.ctx.value.state == "Draft" ? undefined : true });

  const certificateFO: FindOptions = {
    queryName: CertificateEntity,
    filterOptions: [
      model.skills.length > 0 ? { token: CertificateEntity.token(c => c.entity.skillLevels).any().append(s => s.skill), operation: 'IsIn', value: model.skills.map(s => s.element), pinned: { column: 1, label: "For Selected skills", active: "Checkbox_Checked" } } : null
    ]
  };

  const trainingFO: FindOptions = {
    queryName: TrainingEntity,
    filterOptions: [
      model.skills.length > 0 ? { token: CertificateEntity.token(c => c.entity.skillLevels).any().append(s => s.skill), operation: 'IsIn', value: model.skills.map(s => s.element), pinned: { column: 1, label: "For Selected skills", active: "Checkbox_Checked" } } : null
    ]
  };

  function createTarget(targetType: AgreementTargetType, certificate?: Lite<CertificateEntity>, training?: Lite<TrainingEntity>): void {
    var newTarget = AgreementTargetEntity.New({
      type: targetType,
    });
    if (targetType == "Learning" || targetType == "Experience")
      newTarget.skillLevels = model.skills.map(s => {
        var sd = selectedSkillLevels?.get(s.element.id!)!;
        return newMListElement(SkillLevelEmbedded.New({ skill: s.element, level: sd?.level?.level }));
      });
    if (targetType == "Training")
      newTarget.training = training!;
    if (targetType == 'Certificate')
      newTarget.certificate = certificate!;

    ctx.value.targets.push(newMListElement(newTarget));
  }

  return (
    <div>
      <div className="row">
        <div className="col-sm-5 bg-light">
          <div style={{ visibility: ctx.readOnly ? "hidden" : undefined }}>
            <div className="row">
              <div className="col-sm-6">
                <EntityCombo ctx={modelCtx.subCtx(m => m.career)}
                  data={mixin?.careerPaths.map(a => a.element.careerPath) ?? []}
                  view
                  find
                  remove
                  onChange={() => {
                    const userCarrerPath = model.career && mixin?.careerPaths.filter(a => is(a.element.careerPath, model.career));
                    modelCtx.value.groupSteps = userCarrerPath?.map(a => newMListElement(GroupStepEmbedded.New({ skillGroup: a.element.skillGroup, step: a.element.step }))) ?? 
                      [newMListElement(GroupStepEmbedded.New({ skillGroup: null, step: null }))];
                    forceUpdate();
                  }}
                />
              </div>
              <div className="col-sm-6">
                <EntityTable ctx={modelCtx.subCtx(m => m.groupSteps)} columns={[
                  {
                    property: a => a.skillGroup, 
                    template: (gCtx) => <EntityCombo ctx={gCtx.subCtx(m => m.skillGroup)}
                      findOptions={{
                        queryName: CareerSkillGroupEntity, 
                        filterOptions: [
                          { token: CareerSkillGroupEntity.token(a => a.careerPath), value: modelCtx.value.career },
                          { token: CareerSkillGroupEntity.token(a => a.isOptional), value: true }
                        ]
                      }}
                      remove
                      onChange={() => {
                        const userCarrerPath = model.career && mixin?.careerPaths.firstOrNull(a => is(a.element.careerPath, model.career) && a.element.skillGroup == null || is(a.element.skillGroup, gCtx.value.skillGroup))?.element.step;
                        gCtx.value.step = userCarrerPath ?? null;
                        gCtx.value.modified = true;
                        forceUpdate();
                      }}
                    />
                  },
                  {
                    property: a => a.step,
                    template: (gCtx) => {
                      var currentStep = model.career && mixin?.careerPaths.singleOrNull(a => is(a.element.careerPath, model.career) && (a.element.skillGroup == null || is(a.element.skillGroup, gCtx.value.skillGroup)))?.element.step;
                      var nextStep = currentStep && toLite(careerPathSteps?.firstOrNull(a => a.step == (currentStep?.model as CareerPathStepLiteModel).step + 1));

                      return (
                        <div> 
                          <EntityCombo ctx={gCtx.subCtx(m => m.step)} onChange={forceUpdate}
                            data={careerPathSteps?.map(a=> toLite(a)) ?? []}
                          />
                          <div className="row">
                            <div className="col-sm-6">
                              {currentStep && user && <LinkButton title={AgreementMessage.Current.niceToString()} className={classes('salary-range', is(gCtx.value.step, currentStep) && 'disabled')}
                                onClick={e => {
                                  gCtx.value.step = currentStep!;
                                  forceUpdate();
                                }}>{AgreementMessage.Current.niceToString()}</LinkButton>}
                            </div>
                            <div className="col-sm-6 text-end">
                              {nextStep && user && <LinkButton title={AgreementMessage.Next.niceToString()} className={classes('salary-range', is(gCtx.value.step, nextStep) && 'disabled')}
                                onClick={e => {
                                  gCtx.value.step = nextStep!;
                                  forceUpdate();
                                }}>{AgreementMessage.Next.niceToString()}</LinkButton>}
                            </div>
                          </div>
                        </div>
                      );
                    }
                  }]} />

              </div>
              <EntityCheckboxList
                ctx={modelCtx.subCtx(m => m.skills)}
                label={<span>
                  <strong>{AgreementModel.nicePropertyName(p => p.skills)}</strong>
                  <label style={{ fontWeight: 'normal' }} ><input className='ms-3 me-1' type='checkbox' checked={onlyBacklog} onChange={v => setOnlyBacklog(a => !a)} />Only Backlog</label>
                </span>}
                formGroupHtmlAttributes={{ className: "planning-skills" }}
                columnCount={1}
                data={skillsInOrder.filter(a => {
                  if (!onlyBacklog) 
                    return true;

                  var sl = selectedSkillLevels?.get(a.id!)?.level;

                  return sl != null && !isDone(sl); 
                })}
                groupElementsBy={r => skillToGroups?.get(r.entity?.entity?.id)}
                groupStringify={g => CareerSkillGroupEntity.isLite(g) ? liteKey(g) : "NONE"}
                renderGroupTitle={g => CareerSkillGroupEntity.isLite(g) ? getToString(g) : " - No Group - "}
                onChange={forceUpdate}
                onRenderItem={s => {
                  const skill = s.row.entity as Lite<SkillEntity>;

                  const sd = selectedSkillLevels?.get(skill.id!);
                  const userSkill = userSkillMap?.get(skill.id!)?.skillLevel ?? 0;
                  return (
                    <div className='d-inline-flex'>
                      <SkillLevelTooltip level={!sd ? userSkill : (sd?.level?.level ?? 0)} skill={skill}
                        userLevel={!sd? undefined : userSkill}
                        iconNormal="bullseye"
                        isOther={sd ? undefined : skillToGroups?.get(skill.id!) ? "OtherSkillGroup" : (skill.model as SkillLiteModel).subTopic ? "Classified" : "Unclassified" } />
                      <small className={classes('ms-1')} style={{ color: sd?.level != null && isDone(sd.level) ? "#ddd" : undefined }}>
                        {getToString(skill)} <EntityLink lite={skill}>{EntityBaseController.getViewIcon()}</EntityLink>
                      </small>
                    </div>
                  );
                }}
              />
            </div>
          </div>
          <div className="col-sm-7">
            <div className="row">
              <div className="col-sm-4">
                <AutoLine ctx={ctx.subCtx(pl => pl.user)} readOnly />
              </div>
              <div className="col-sm-2">
                <AutoLine ctx={ctx.subCtx(pl => pl.state)} readOnly />
              </div>
              <div className="col-sm-2">
                <AutoLine ctx={ctx.subCtx(pl => pl.agreedOn)} />
              </div>
              <div className="col-sm-2">
                <SearchValueLine ctx={ctx} findOptions={{
                  queryName: CheckInEntity,
                  filterOptions: [{ token: CheckInEntity.token(p => p.user), value: user, frozen: true }]
                }} findButton={false} onRender={(a, c) => <button onClick={c.handleClick} className={classes("btn btn-sm " + (a ? "btn-info" : "btn-light"))} style={{ marginTop: "-6px" }}>
                  {a == null ? "…" : CheckInEntity.niceCount(a)}
                </button>} />
              </div>
              <div className="col-sm-2">
                <SearchValueLine ctx={ctx} findOptions={{
                  queryName: RoleAssignmentEntity,
                  filterOptions: [{ token: RoleAssignmentEntity.token(p => p.user), value: user, frozen: true }]
                }} findButton={false} onRender={(a, c) => <button onClick={c.handleClick} className={classes("btn btn-sm " + (a ? "btn-info" : "btn-light"))} style={{ marginTop: "-6px" }}>
                  {a == null ? "…" : a == 1 ? "1 Role" : `${a} Roles`}
                </button>} />
              </div>
            </div>
            {userSkills && <EntityRepeater ctx={ctx.subCtx(pl => pl.targets)} find={false} create={false} avoidFieldSet="h5"
              getComponent={ectx => <AgreementTarget ctx={ectx} deps={[userVersion]} onUserSkillChanged={updateUserVersion} userSkills={userSkills!} active={ctx.value.state == "Active"} />}
            />}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 60 }}>
              <button className='sf-line-button btn btn-sm input-group-text sf-default'
                disabled={ctx.readOnly}
                style={{ flex: 1 }}
                onClick={async e => {
                  e.preventDefault();
                  var cert = await Finder.find<CertificateEntity>(certificateFO);
                  if (!cert)
                    return;
                  createTarget('Certificate', cert);
                  forceUpdate();
                }} >
                <FontAwesomeIcon icon='plus' className='me-1' />
                <FontAwesomeIcon icon='certificate' color="goldenrod" className='me-1' /> {AgreementTargetType.niceToString('Certificate')}
                <SearchValue findOptions={certificateFO} deps={[model.skills.length]}
                  onRender={v => <small className={classes('ms-2', model.skills.length > 0 && v > 0 && "badge badge-pill bg-secondary")}>{v}</small>}
                />
              </button>
              <button className='sf-line-button btn btn-sm input-group-text sf-default'
                disabled={ctx.readOnly}
                style={{ flex: 1 }}
                onClick={async e => {
                  e.preventDefault();
                  var training = await Finder.find<TrainingEntity>(trainingFO);
                  if (!training)
                    return;
                  createTarget('Training', undefined, training);
                  forceUpdate();
                }}>
                <FontAwesomeIcon icon='plus' className='me-1' />
                <FontAwesomeIcon icon='graduation-cap' color='#0793da' className='me-1' /> {AgreementTargetType.niceToString('Training')}
                <SearchValue findOptions={trainingFO} deps={[model.skills.length]}
                  onRender={v => <small className={classes('ms-2', model.skills.length > 0 && v > 0 && "badge badge-pill bg-secondary")}>{v}</small>}
                />
              </button>
              <button className='sf-line-button btn btn-sm input-group-text sf-default'
                disabled={ctx.readOnly}
                style={{ flex: 1 }}
                onClick={e => {
                  e.preventDefault();
                  createTarget('Learning');
                  forceUpdate();
                }} >
                <FontAwesomeIcon icon='plus' className='me-1' />
                <FontAwesomeIcon icon='book' color='blue' className='me-1' /> {AgreementTargetType.niceToString('Learning')}
              </button>
              <button className='sf-line-button btn btn-sm input-group-text sf-default'
                disabled={ctx.readOnly}
                style={{ flex: 1 }}
                onClick={e => {
                  e.preventDefault();
                  createTarget('Experience');
                  forceUpdate();
                }} >
                <FontAwesomeIcon icon='plus' className='me-1' />
                <FontAwesomeIcon icon='hammer' color='brown' className='me-1' /> {AgreementTargetType.niceToString('Experience')}
              </button>
              <button className='sf-line-button btn btn-sm input-group-text sf-default'
                disabled={ctx.readOnly}
                style={{ flex: 1 }}
                onClick={async e => {
                  e.preventDefault();
                  createTarget('Text');
                  forceUpdate();
                }} >
                <FontAwesomeIcon icon='plus' className='me-1' />
                <FontAwesomeIcon icon='text' color='green' className='me-1' /> {AgreementTargetType.niceToString('Text')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function stepLite(lite: Lite<CareerPathStepEntity>): Lite<CareerPathStepEntity> {
  if (CareerPathStepLiteModel.isInstance(lite.model))
    return newLite(CareerPathStepEntity, lite.id!, "Step " + lite.model.step);

  return lite;
}
