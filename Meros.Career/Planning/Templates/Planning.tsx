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
import { clone } from "@framework/Reflection";
import AutoLineModal from "../../../../Framework/Signum/React/AutoLineModal";
import { classes } from "../../../../Framework/Signum/React/Globals";
import { SkillLevel, SkillLevelTooltip } from "../../Skills/SkillLevel";
import PlanningTarget from "./PlanningTarget";
import { ProtocolEntity } from "../../Protocol/Meros.Career.Protocol";
import { AuthClient } from "@extensions/Signum.Authorization/AuthClient";
import { isPermissionAuthorized } from "@framework/AppContext";

export default function Planning(p: { ctx: TypeContext<PlanningEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();

  const user = useAPI(() => p.ctx.value.user === undefined ? Promise.resolve(undefined) : p.ctx.value.user === null ? Promise.resolve(null) : Navigator.API.fetch(p.ctx.value.user), [p.ctx.value.user], { avoidReset: true });
  const [showAll, setShowAll] = React.useState(false);

  
  const userSalary = Cryptography.useUserSalaryRange(user);

  const [userVersion, updateUserVersion] = useVersion();
  const nextSalaryLevel = useAPI(() => !SalaryRangeEntity.isInstance(userSalary) ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: SalaryRangeEntity,
    filterOptions: [{ token: SalaryRangeEntity.token(s => s.id), operation: 'GreaterThan', value: userSalary.id }],
  }).then(list => list?.orderBy(l => l.id).firstOrNull()), [userSalary], { avoidReset: true });

  var generalSkills = SkillClient.useGeneralSkillEntities();

  var userSkills = useAPI(() => user == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: UserSkillEntity,
    filterOptions: [{ token: UserSkillEntity.token(us => us.user), value: user }]
  }), [user, userVersion], { avoidReset: true });

  const model = React.useMemo(() => PlanningModel.New({
    salaryRange: !SalaryRangeEntity.isInstance(userSalary) ? undefined : userSalary,
    careerPath: user ? getMixin(user, UserCareerMixin).careerPath ?? undefined : undefined,
  }), [userSalary, user]);

  const practice = Finder.useInDB(model.careerPath, CareerPathEntity.token(a => a.relatedToPractice));

  var maxSalaryLevel = useAPI(() => model.careerPath == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: CareerPathRangeEntity,
    filterOptions: [
      { token: CareerPathRangeEntity.token(cpl => cpl.careerPath), value: model.careerPath }
    ]
  }).then(list => list.orderBy(cpl => cpl.salaryRange.id).last().salaryRange), [model.careerPath], { avoidReset: true });

  var careerPathLevel = useAPI(() => model.careerPath == null || model.salaryRange == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: CareerPathRangeEntity,
    filterOptions: [
      { token: CareerPathRangeEntity.token(cpl => cpl.careerPath), value: model.careerPath },
      { token: CareerPathRangeEntity.token(cpl => cpl.salaryRange), value: model.salaryRange }
    ]
  }).then(list => list.first()), [model.careerPath, model.salaryRange], { avoidReset: true });

  var skillGroupMap = useAPI(() => careerPathLevel && Navigator.API.fetch<CareerPathEntity>(careerPathLevel?.careerPath)
    .then(e => e.specificSkills.map(s => ({ skill: s.element.skill, group: s.element.group })).toMap(s => s.skill.id?.toString()!, s => getToString(s.group))), [careerPathLevel], { avoidReset: true });

  if (userSalary === undefined || careerPathLevel === undefined || userSkills === undefined ||
    generalSkills === undefined || skillGroupMap === undefined || maxSalaryLevel === undefined)
    return JavascriptMessage.loading.niceToString();

  const orderMap: { [key: string]: number } = generalSkills.reduce((acc, item, index) => {
    acc[item.id!] = index;
    return acc;
  }, {} as { [key: string]: number });

  const sortedGS = model.salaryRange?.skillLevels.sort((a, b) => {
    return orderMap[a.element.skill.id!] - orderMap[b.element.skill.id!];
  });

  var usMap = userSkills?.toMap(s => s.skill.id);

  var modelCtx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  function isDone(sle: SkillLevelEmbedded) {
    var us = usMap?.get(sle.skill.id);
    return us != null && us.skillLevel != null && us.skillLevel >= sle.level;
  }

  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var mgs = sortedGS?.filter(gs => showAll || !isDone(gs.element)).map(a => a.element).toMap(s => s.skill.id!);
  var mss = careerPathLevel?.skillLevels.filter(cps => showAll || !isDone(cps.element)).map(sd => sd.element).toMap(s => s.skill.id!);
  var missedSkills = mss ? new Map([...mgs, ...mss]) : mgs;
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
        var sd = missedSkills?.get(s.element.id!)!;
        return newMListElement(SkillLevelEmbedded.New({ skill: sd.skill, level: sd.level }));
      });
    if (targetType == 'Certificate')
      newTarget.certificate = certificate!;
    ctx.value.targets.push(newMListElement(newTarget));
  }
  
  return (
    <div>
      <div className="row">
        <div className="col-sm-5 bg-light">
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={modelCtx.subCtx(m => m.careerPath)} />
            </div>
            <div className="col-sm-6">
              <EntityCombo ctx={modelCtx.subCtx(m => m.salaryRange)} onChange={forceUpdate}
                optionHtmlAttributes={r => SalaryRangeEntity.isInstance(userSalary) && is(r?.entity, userSalary) ? { style: { fontWeight: 'bold' } } :
                  r?.entity?.id && maxSalaryLevel?.id && r.entity.id > maxSalaryLevel.id ? { style: { color: 'lightgray' } } : {}}
              />
              <div className="row">
                <div className="col-sm-6">
                  {SalaryRangeEntity.isInstance(userSalary) && user && <a className={classes('salary-range', is(userSalary, model.salaryRange) && 'disabled')} href="#"
                    onClick={e => {
                      e.preventDefault();
                      model.salaryRange = userSalary;
                      model.careerPath = getMixin(user, UserCareerMixin).careerPath!;
                      forceUpdate();
                    }}>{PlanningMessage.Current.niceToString()}</a>}
                </div>
                <div className="col-sm-6 text-end">
                  {nextSalaryLevel && user && <a className={classes('salary-range', is(nextSalaryLevel, model.salaryRange) && 'disabled')} href="#"                    
                    onClick={e => {
                      e.preventDefault();
                      model.salaryRange = nextSalaryLevel;
                      model.careerPath = getMixin(user, UserCareerMixin).careerPath!;
                      forceUpdate();
                    }}>{PlanningMessage.Next.niceToString()}</a>}
                </div>
              </div>
            </div>
          </div>
          {missedSkills && <EntityCheckboxList
            ctx={modelCtx.subCtx(m => m.skills)}
            label={<span>
              <strong>{PlanningModel.nicePropertyName(p => p.skills)}</strong>
              <label style={{ fontWeight: 'normal' }} ><input className='ms-3 me-1' type='checkbox' checked={showAll} onChange={v => setShowAll(a => !a)} />{PlanningMessage.ShowAll.niceToString()}</label>
            </span>}
            formGroupHtmlAttributes={{ className: "planning-skills" }}
            columnCount={1}
            data={Array.from(missedSkills.values()).map(s => toLite(s.skill))}
            groupElementsBy={r => missedSkills.get(r.entity!.id!)?.skill.isGeneral ? PlanningMessage.GeneralSkills.niceToString() : skillGroupMap?.get(r.entity!.id?.toString()!) ?? "Not grouped"}
            onChange={forceUpdate}
            onRenderItem={s => {
              var sd = missedSkills.get(s.row.entity!.id!);
              return (
                <div className='d-inline-flex'>
                  {sd && <SkillLevelTooltip level={sd.level} skill={sd.skill} userLevel={usMap?.get(sd.skill.id)?.skillLevel ?? 0} practiceOrUser={practice ?? null} />}
                  {sd && <small className={classes('ms-1')} style={{ color: isDone(sd) ? "#ddd" : undefined }}>{getToString(sd.skill)}</small>}
                </div>
              );
            }}
          />}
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

