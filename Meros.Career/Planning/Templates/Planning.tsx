import React from "react";
import { AutoLine, EntityCheckboxList, EntityCombo, EntityRepeater, TypeContext } from "@framework/Lines";
import { PlanningEntity, PlanningMessage, PlanningModel, PlanningTargetEntity, PlanningTargetType } from "../Meros.Career.Planning";
import { Cryptography } from '../../Career/Cryptography'
import { getMixin, getToString, is, JavascriptMessage, Lite, newMListElement, toLite, toMList } from "@framework/Signum.Entities";
import { EntityLink, FindOptions, SearchValue, SearchValueLine } from "../../../../Framework/Signum/React/Search";
import { CareerPathEntity, CareerPathRangeEntity, CertificateEntity, SalaryRangeEntity, SkillLevelEmbedded, SkillEntity, UserCareerMixin, UserSkillEntity, UserCareerPermission } from "../../Meros.Career";
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { useAPI, useForceUpdate, useVersion } from "../../../../Framework/Signum/React/Hooks";
import { SkillClient } from "../../SkillClient";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { clone, newLite } from "@framework/Reflection";
import AutoLineModal from "../../../../Framework/Signum/React/AutoLineModal";
import { classes } from "../../../../Framework/Signum/React/Globals";
import { SkillLevel, SkillLevelTooltip } from "../../Skills/SkillLevel";
import PlanningTarget from "./PlanningTarget";
import { ProtocolEntity } from "../../Protocol/Meros.Career.Protocol";
import { AuthClient } from "@extensions/Signum.Authorization/AuthClient";
import { isPermissionAuthorized } from "@framework/AppContext";
import SalaryRange from "../../Career/SalaryRange";

export default function Planning(p: { ctx: TypeContext<PlanningEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();

  const user = useAPI(() => p.ctx.value.user === undefined ? Promise.resolve(undefined) : p.ctx.value.user === null ? Promise.resolve(null) : Navigator.API.fetch(p.ctx.value.user), [p.ctx.value.user], { avoidReset: true });
  const [showAll, setShowAll] = React.useState(false);

  const userSalary = Cryptography.useUserSalaryRange(user);

  const model = React.useMemo(() => PlanningModel.New({
    careerPath: user ? getMixin(user, UserCareerMixin).careerPath ?? undefined : undefined,
  }), [user]);

  const [userVersion, updateUserVersion] = useVersion();
  const careerPathRanges = Finder.useResultTableTyped(!model.careerPath ? null : {
    queryName: CareerPathRangeEntity,
    filterOptions: [
      { token: CareerPathRangeEntity.token(a => a.careerPath), value: model.careerPath },
    ],
    orderOptions: [
      { token: CareerPathRangeEntity.token(a => a.salaryRange), orderType: "Ascending" },
      { token: CareerPathRangeEntity.token(a => a.subStep), orderType: "Ascending" },
    ]
  }, {
    entity: CareerPathRangeEntity.token(a => a.entity),
    careerPath: CareerPathRangeEntity.token(a => a.careerPath),
    salaryRange: CareerPathRangeEntity.token(a => a.salaryRange),
    subStep: CareerPathRangeEntity.token(a => a.subStep),
  });

  const userCarrerPathRanges = Finder.useResultTableTyped(!user ? null : {
    queryName: CareerPathRangeEntity,
    filterOptions: [
      { token: CareerPathRangeEntity.token(a => a.careerPath), value: getMixin(user, UserCareerMixin).careerPath },
    ],
    orderOptions: [
      { token: CareerPathRangeEntity.token(a => a.salaryRange), orderType: "Ascending" },
      { token: CareerPathRangeEntity.token(a => a.subStep), orderType: "Ascending" },
    ]
  }, {
    entity: CareerPathRangeEntity.token(a => a.entity),
    careerPath: CareerPathRangeEntity.token(a => a.careerPath),
    salaryRange: CareerPathRangeEntity.token(a => a.salaryRange),
    subStep: CareerPathRangeEntity.token(a => a.subStep),
  });


  React.useEffect(() => {
    var cpr = careerPathRanges == null ? null :
      !SalaryRangeEntity.isInstance(userSalary) ? careerPathRanges?.firstOrNull() :
        careerPathRanges.filter(a => is(a.salaryRange, userSalary)).onlyOrNull();

    model.careerPathRange = cpr?.entity!;

  }, [user, model.careerPath, Boolean(careerPathRanges), userSalary]);

  const generalSkills = SkillClient.useGeneralSkillEntities();

  const userSkills = useAPI(() => user == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: UserSkillEntity,
    filterOptions: [{ token: UserSkillEntity.token(us => us.user), value: user }]
  }), [user, userVersion], { avoidReset: true });

  const practice = Finder.useInDB(model.careerPath, CareerPathEntity.token(a => a.relatedToPractice));

  const careerPathRange = Navigator.useFetchInState(model.careerPathRange, { avoidReset: true });
  const salaryRange = careerPathRange?.salaryRange;
  const careerPath = Navigator.useFetchInState(model.careerPath, { avoidReset: true });

  const skillGroupMap = new Map([
    ...(generalSkills?.map(a => [a.id!, PlanningMessage.GeneralSkills.niceToString()] as const) ?? []),
    ...(careerPath?.specificSkills.map(a => [a.element.skill.id!, getToString(a.element.group)] as const) ?? []),
  ]);

  const userSkillMap = userSkills?.toMap(s => s.skill.id!);

  const modelCtx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  function isDone(sle: SkillLevelEmbedded) {
    var us = userSkillMap?.get(sle.skill.id!);
    return us != null && us.skillLevel != null && us.skillLevel >= sle.level;
  }

  const skillsInOrder = [
    ...(generalSkills?.map(s => toLite(s)) ?? []),
    ...(careerPath?.specificSkills.map(a => a.element.skill) ?? [])
  ];

  const skillLevelsMap = new Map([
    ...(salaryRange?.skillLevels.map(a => [a.element.skill.id!, a.element] as const) ?? []),
    ...(careerPathRange?.skillLevels.map(a => [a.element.skill.id!, a.element] as const) ?? []),
  ]);

  const ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });

  const certificateFO: FindOptions = {
    queryName: CertificateEntity,
    filterOptions: [{ token: CertificateEntity.token(c => c.entity.skillLevels).any().append(s => s.skill), operation: 'IsIn', value: model.skills.map(s => s.element) }]
  };

  function createTarget(targetType: PlanningTargetType, certificate?: Lite<CertificateEntity>): void {
    var newTarget = PlanningTargetEntity.New({
      type: targetType,
    });
    if (targetType == "Learning" || targetType == "Experience")
      newTarget.skillLevels = model.skills.map(s => {
        var sd = skillLevelsMap?.get(s.element.id!)!;
        return newMListElement(SkillLevelEmbedded.New({ skill: sd.skill, level: sd.level }));
      });
    if (targetType == 'Certificate')
      newTarget.certificate = certificate!;
    ctx.value.targets.push(newMListElement(newTarget));
  }

  var compatible = !SalaryRangeEntity.isInstance(userSalary) ? null : userCarrerPathRanges?.filter(a => is(userSalary, a.salaryRange)).map(a => a.entity);
  var current = compatible?.length == 1 ? compatible.single() : null;
  var next = compatible?.length == 1 && SalaryRangeEntity.isInstance(userSalary) ? careerPathRanges?.filter(a => userSalary.id as number + 1 == a.salaryRange.id).map(a => a.entity).onlyOrNull() : null;

  return (
    <div>
      <div className="row">
        <div className="col-sm-5 bg-light">
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={modelCtx.subCtx(m => m.careerPath)} onChange={forceUpdate} />
            </div>
            <div className="col-sm-6">
              <EntityCombo ctx={modelCtx.subCtx(m => m.careerPathRange)} onChange={forceUpdate}
                data={careerPathRanges?.map(a => a.entity).map(lite => newLite(CareerPathRangeEntity, lite.id!, getToString(lite).between("(", ")"))) ?? []}
                toStringFromData
                optionHtmlAttributes={r => compatible?.some(a => is(r?.entity, a)) ? ({ style: { fontWeight: 'bold' } }) : {  }}
              />
              <div className="row">
                <div className="col-sm-6">
                  {current && user && <a className={classes('salary-range', is(careerPathRange, current) && 'disabled')} href="#"
                    onClick={e => {
                      e.preventDefault();
                      model.careerPathRange = current!;
                      model.careerPath = getMixin(user!, UserCareerMixin).careerPath!;
                      forceUpdate();
                    }}>{PlanningMessage.Current.niceToString()}</a>}
                </div>
                <div className="col-sm-6 text-end">
                  {next && user && <a className={classes('salary-range', is(careerPathRange, next) && 'disabled')} href="#"                    
                    onClick={e => {
                      e.preventDefault();
                      model.careerPathRange = next!;
                      model.careerPath = getMixin(user, UserCareerMixin).careerPath!;
                      forceUpdate();
                    }}>{PlanningMessage.Next.niceToString()}</a>}
                </div>
              </div>
            </div>
          </div>
          <EntityCheckboxList
            ctx={modelCtx.subCtx(m => m.skills)}
            label={<span>
              <strong>{PlanningModel.nicePropertyName(p => p.skills)}</strong>
              <label style={{ fontWeight: 'normal' }} ><input className='ms-3 me-1' type='checkbox' checked={showAll} onChange={v => setShowAll(a => !a)} />{PlanningMessage.ShowAll.niceToString()}</label>
            </span>}
            formGroupHtmlAttributes={{ className: "planning-skills" }}
            columnCount={1}
            data={skillsInOrder.filter(a => showAll || skillLevelsMap.get(a.id!) == null || !isDone(skillLevelsMap.get(a.id!)!))}
            groupElementsBy={r => skillGroupMap.get(r.entity!.id!) ?? "Not grouped"}
            onChange={forceUpdate}
            onRenderItem={s => {
              const skill = s.row.entity as Lite<SkillEntity>;
              var sd = skillLevelsMap?.get(s.row.entity!.id!);
              return (
                <div className='d-inline-flex'>
                  <SkillLevelTooltip level={sd?.level ?? 0} skill={skill} userLevel={userSkillMap?.get(skill.id!)?.skillLevel ?? 0} practiceOrUser={practice ?? null} />
                  <small className={classes('ms-1')} style={{ color: sd != null && isDone(sd) ? "#ddd" : undefined }}>{getToString(skill)}</small>
                </div>
              );
            }}
          />
        </div>
        <div className="col-sm-7">
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(pl => pl.user)} readOnly
                helpText={
                  userSalary === undefined ? "…" :
                    userSalary === null ? "- salary range not set -" : 
                      SalaryRangeEntity.isInstance(userSalary) ? getToString(userSalary) :
                        <span><FontAwesomeIcon icon="lock"/> <a href="#" onClick={e => {
                          e.preventDefault();
                          if (isPermissionAuthorized(UserCareerPermission.ShowGlobalKey))
                            Cryptography.askGlobalKey();
                          else if (is(AuthClient.currentUser(), ctx.value.user))
                            Cryptography.askUserKey();
                          else
                            throw new Error("Unexpected");
                        }}>Salary Range Locked</a></span>
                    } />
            </div>
            <div className="col-sm-3">
              <AutoLine ctx={ctx.subCtx(pl => pl.date)} />
            </div>
            <div className="col-sm-3">
              <SearchValueLine ctx={ctx} findOptions={{
                queryName: ProtocolEntity,
                filterOptions: [{ token: ProtocolEntity.token(p => p.user), value: user, frozen: true }]
              }} />
            </div>
          </div>
          {userSkills && <EntityRepeater ctx={ctx.subCtx(pl => pl.targets)} find={false} create={false} avoidFieldSet
            getComponent={ectx => <PlanningTarget ctx={ectx} deps={[userVersion]} onUserSkillChanged={updateUserVersion} userSkills={userSkills!} />}
          />}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 60 }}>
            <button className='sf-line-button btn btn-sm input-group-text sf-default'
              disabled={model.skills.length == 0}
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
              <FontAwesomeIcon icon='certificate' color="gold" className='me-1' /> {PlanningTargetType.niceToString('Certificate')}
              <SearchValue findOptions={certificateFO} deps={[model.skills.length]} onRender={v => <small className='ms-2'>{v}</small>} />
            </button>
            <button className='sf-line-button btn btn-sm input-group-text sf-default'
              style={{ flex: 1 }}
              onClick={e => {
                e.preventDefault();
                createTarget('Learning');
                forceUpdate();
              }} >
              <FontAwesomeIcon icon='plus' className='me-1' />
              <FontAwesomeIcon icon='book' color='blue' className='me-1' /> {PlanningTargetType.niceToString('Learning')}
            </button>
            <button className='sf-line-button btn btn-sm input-group-text sf-default'
              style={{ flex: 1 }}
              onClick={e => {
                e.preventDefault();
                createTarget('Experience');
                forceUpdate();
              }} >
              <FontAwesomeIcon icon='plus' className='me-1' />
              <FontAwesomeIcon icon='hammer' color='brown' className='me-1' /> {PlanningTargetType.niceToString('Experience')}
            </button>
            <button className='sf-line-button btn btn-sm input-group-text sf-default'
              style={{ flex: 1 }}
              onClick={async e => {
                e.preventDefault();
                createTarget('Text');
                forceUpdate();
              }} >
              <FontAwesomeIcon icon='plus' className='me-1' />
              <FontAwesomeIcon icon='text' color='green' className='me-1' /> {PlanningTargetType.niceToString('Text')}
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}

