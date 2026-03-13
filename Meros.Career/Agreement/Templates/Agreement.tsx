import React from "react";
import { AutoLine, EntityBaseController, EntityCheckboxList, EntityCombo, EntityRepeater, EntityTable, EnumLine, FormGroup, TypeContext } from "@framework/Lines";
import { AgreementEntity, AgreementMessage, AgreementModel, AgreementTargetEntity, AgreementTargetType, GroupStepEmbedded } from "../Meros.Career.Agreement";
import { getMixin, getToString, is, JavascriptMessage, Lite, liteKey, newMListElement, toLite, toMList } from "@framework/Signum.Entities";
import { EntityLink, FindOptions, SearchValue, SearchValueLine } from "../../../../Framework/Signum/React/Search";
import {
  CareerPathEntity, CareerSkillGroupEntity, CareerSkillGroupStepEntity, CareerSkillGroupType, CertificateEntity, SalaryRangeEntity, SkillLevelEmbedded, SkillEntity,
  SkillLiteModel, UserCareerMixin, UserSkillEntity, UserCareerPermission, 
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
import { CareerClient } from "../../CareerClient";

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
          step: a.element.step ?? 1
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
    queryName: CareerSkillGroupStepEntity,
    filterOptions: [
      {
        token: CareerSkillGroupStepEntity.token(a => a.skillGroup.entity!.careerPath),  
        value: career
      },
    ]
  });

  const skillLevelsMap = React.useMemo(() => careerPathSteps?.groupReduceToDictionary(a => a.skillGroup, liteKey, 
    gr => gr.elements.toMap(a => a.step, csg => csg.skillLevels.toDictionary(a => toLite(a.element.skill), liteKey, a => a.element))), [careerPathSteps]);

  const userSkillMap = userSkills?.toDictionary(s => toLite(s.skill), liteKey);

  const modelCtx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  function isDone(sle: SkillLevelEmbedded) {
    var us = userSkillMap?.get(toLite(sle.skill));
    return us != null && us.skillLevel != null && us.skillLevel >= sle.level;
  }

  const skillToGroups = career?.skillGroups.flatMap(a => a.element.skills.map(mle => ({ skill: mle.element, csg: a.element })))
    .groupReduceToDictionary(a => a.skill, liteKey, gr => gr.elements.orderBy(a => a.csg.type == "General" ? 0 : a.csg.type == "Career" ? 1 : modelCtx.value.groupSteps.some(cs => is(cs.element.skillGroup, a.csg)) ? 1 : 2).first().csg);

  const maxStep = model.groupSteps.firstOrNull(a => a.element.skillGroup == null)?.element.step ?? model.groupSteps.max(a => a.element.step) ?? 1;

  const liteToSkill = careerPathSteps?.flatMap(a => a.skillLevels).map(a => a.element.skill).toDictionaryDistinct(a => toLite(a), liteKey);

  const selectedSkillLevels = career?.skillGroups
    .flatMap(sg => {

      var dic = skillLevelsMap?.get(toLite(sg.element));

      if (sg.element.type != "Specialization")
        return sg.element.skills.map(a => dic?.get(maxStep)?.get(a.element));
      
      var gr = model.groupSteps.singleOrNull(g => is(g.element.skillGroup, sg.element));
      if (!gr)
        return [];

      return sg.element.skills.map(a => dic?.get((gr?.element.step) ?? 1)?.get(a.element));
    })
    .notNull()
    .groupReduceToDictionary(sl => toLite(sl.skill), liteKey, gr => gr.elements.maxBy(a => a.level)!);

  const skillsInOrder = [
    ...(selectedSkillLevels?.values().map(a => toLite(a.skill)) ?? []),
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
        var sd = selectedSkillLevels?.get(toLite(s.element))!;
        return newMListElement(SkillLevelEmbedded.New({ skill: s.element, level: sd?.level }));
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
            <EntityCombo ctx={modelCtx.subCtx(m => m.career)}
              data={mixin?.careerPaths.map(a => a.element.careerPath).distinctBy(a=>a.id) ?? []}
              view
              find
              remove
              onChange={() => {
                const userCarrerPath = model.career && mixin?.careerPaths.filter(a => is(a.element.careerPath, model.career));
                modelCtx.value.groupSteps = userCarrerPath?.map(a => newMListElement(GroupStepEmbedded.New({ skillGroup: a.element.skillGroup, step: a.element.step ?? 1 }))) ?? 
                  [newMListElement(GroupStepEmbedded.New({ skillGroup: null, step: 1 }))];
                forceUpdate();
              }}
            />
            <EntityTable ctx={modelCtx.subCtx(m => m.groupSteps)} onChange={forceUpdate} avoidFieldSet columns={[
              {
                property: a => a.skillGroup, 
                template: (gCtx) => <EntityCombo ctx={gCtx.subCtx(m => m.skillGroup)}
                  findOptions={{
                    queryName: CareerSkillGroupEntity, 
                    filterOptions: [
                      { token: CareerSkillGroupEntity.token(a => a.careerPath), value: modelCtx.value.career },
                      { token: CareerSkillGroupEntity.token(a => a.type), value: CareerSkillGroupType.value("Specialization") }
                    ]
                  }}
                  onChange={() => {
                    const userCarrerPath = model.career && mixin?.careerPaths.firstOrNull(a => is(a.element.careerPath, model.career) && a.element.skillGroup == null || is(a.element.skillGroup, gCtx.value.skillGroup))?.element.step;
                    gCtx.value.step = userCarrerPath ?? 1;
                    gCtx.value.modified = true;
                    forceUpdate();
                  }}
                />
              },
              {
                property: a => a.step,
                template: (gCtx) => {

                  var thisCareerPath = model.career && mixin?.careerPaths.filter(a => is(a.element.careerPath, model.career));

                  var currentStep = gCtx.value.skillGroup ? 
                    thisCareerPath?.singleOrNull(a => is(a.element.skillGroup, gCtx.value.skillGroup))?.element.step : 
                    thisCareerPath?.singleOrNull(a => a.element.skillGroup == null)?.element.step;
                      
                  var nextStep = currentStep == null ? null : currentStep + 1;

                  return (
                    <div> 
                      <EnumLine ctx={gCtx.subCtx(m => m.step)} onChange={forceUpdate}
                        optionItems={CareerClient.careerSteps}
                        extraButtons={c => <>
                          {currentStep && user && gCtx.value.step != currentStep && <LinkButton className={classes("sf-line-button", "sf-find", "btn input-group-text")}
                            onClick={e => {
                              gCtx.value.step = currentStep!;
                              forceUpdate();
                            }}
                            title={AgreementMessage.BackToCurrent.niceToString()}>
                            <FontAwesomeIcon aria-hidden={true} icon={"undo"} />
                          </LinkButton>}

                          {nextStep && user && gCtx.value.step == currentStep && <LinkButton className={classes("sf-line-button", "sf-find", "btn input-group-text")}
                            onClick={e => {
                              gCtx.value.step = nextStep!;
                              forceUpdate();
                            }}
                            title={AgreementMessage.Next.niceToString()}>
                            <FontAwesomeIcon aria-hidden={true} icon={"arrow-right"} />
                          </LinkButton>}
                        </>
                        }
                      />
                    </div>
                  );
                }
              }]} />

            <EntityCheckboxList
              ctx={modelCtx.subCtx(m => m.skills)}
              label={<span>
                <strong>{AgreementModel.nicePropertyName(p => p.skills)}</strong>
                <label style={{ fontWeight: 'normal' }} ><input className='ms-3 me-1' type='checkbox' checked={onlyBacklog} onChange={v => setOnlyBacklog(a => !a)} />Only Backlog</label>
              </span>}
              formGroupHtmlAttributes={{ className: "planning-skills" }}
              columnCount={1}
              data={skillsInOrder.filter(skill => {
                if (!onlyBacklog) 
                  return true;

                var sl = selectedSkillLevels?.get(skill);

                return sl != null && !isDone(sl); 
              })}
              groupElementsBy={r => skillToGroups?.get(r.entity as Lite<SkillEntity>)}
              groupStringify={g => CareerSkillGroupEntity.isInstance(g) ? liteKey(toLite(g)) : "NONE"}
              renderGroupTitle={g => CareerSkillGroupEntity.isInstance(g) ? (g.type == "Specialization" ? <strong>{getToString(g)}</strong> : getToString(g)) : " - No Group - "}
              onChange={forceUpdate}
              onRenderItem={s => {
                const skill = s.row.entity as Lite<SkillEntity>;

                const sd = selectedSkillLevels?.get(skill);
                const userSkill = userSkillMap?.get(skill);

                const warning = sd == null && userSkill == null;

                return (
                  <div className='d-inline-flex'>
                    <SkillLevelTooltip level={!sd ? (userSkill?.skillLevel ?? 0) : (sd?.level ?? 0)} skill={sd?.skill ?? userSkill?.skill ?? liteToSkill?.get(skill) ?? skill}
                      userLevel={!sd ? undefined : userSkill?.skillLevel ?? 0}
                      iconNormal="bullseye"
                      isOther={sd ? undefined : skillToGroups?.get(skill) ? "OtherSkillGroup" : (skill.model as SkillLiteModel).subTopic ? "Classified" : "Unclassified"} />
                    <small className={classes('ms-1', warning && "text-warning")} style={{ color: sd?.level != null && isDone(sd) ? "#ddd" : undefined }}>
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
  );
}
