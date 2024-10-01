import React from "react";
import { AutoLine, EntityCheckboxList, EntityCombo, EntityRepeater, TypeContext } from "@framework/Lines";
import { PlanningEntity, PlanningMessage, PlanningModel, PlanningTargetEntity, PlanningTargetType } from "../Meros.Career.Planning";
import { Cryptography } from '../../Career/Cryptography'
import { getMixin, getToString, is, JavascriptMessage, Lite, newMListElement, toLite, toMList } from "@framework/Signum.Entities";
import { EntityLink, FindOptions, SearchValue } from "../../../../Framework/Signum/React/Search";
import { CareerPathEntity, CareerPathLevelEntity, CertificateEntity, SalaryLevelEntity, SkillDegreeEmbedded, SkillEntity, UserCareerMixin, UserSkillEntity } from "../../Meros.Career";
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { useAPI, useForceUpdate } from "../../../../Framework/Signum/React/Hooks";
import { SkillDegree } from "../../Skills/SkillDegree";
import { SkillClient } from "../../SkillClient";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { clone } from "@framework/Reflection";
import AutoLineModal from "../../../../Framework/Signum/React/AutoLineModal";
import { classes } from "../../../../Framework/Signum/React/Globals";

export default function Planning(p: { ctx: TypeContext<PlanningEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();

  const user = useAPI(() => p.ctx.value.user === undefined ? Promise.resolve(undefined) : p.ctx.value.user === null ? Promise.resolve(null) : Navigator.API.fetch(p.ctx.value.user), [p.ctx.value.user], { avoidReset: true });
  const [showAll, setShowAll] = React.useState(false);

  const userSalary = Cryptography.useUserSalaryLevel(user);

  const nextSalaryLevel = useAPI(() => !SalaryLevelEntity.isInstance(userSalary) ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: SalaryLevelEntity,
    filterOptions: [{ token: SalaryLevelEntity.token(s => s.id), operation: 'GreaterThan', value: userSalary.id }],
  }).then(list => list?.orderBy(l => l.id).firstOrNull()), [userSalary], { avoidReset: true });

  var generalSkills = SkillClient.useGeneralSkillEntities();

  var userSkills = useAPI(() => user == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: UserSkillEntity,
    filterOptions: [{ token: UserSkillEntity.token(us => us.user), value: user }]
  }), [user], { avoidReset: true });

  const model = React.useMemo(() => PlanningModel.New({
    salaryLevel: !SalaryLevelEntity.isInstance(userSalary) ? undefined : userSalary,
    careerPath: user ? getMixin(user, UserCareerMixin).careerPath ?? undefined : undefined,
  }), [userSalary, user]);

  var maxSalaryLevel = useAPI(() => model.careerPath == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: CareerPathLevelEntity,
    filterOptions: [
      { token: CareerPathLevelEntity.token(cpl => cpl.careerPath), value: model.careerPath }
    ]
  }).then(list => list.orderBy(cpl => cpl.salaryLevel.id).last().salaryLevel), [model.careerPath], { avoidReset: true });

  var careerPathLevel = useAPI(() => model.careerPath == null || model.salaryLevel == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: CareerPathLevelEntity,
    filterOptions: [
      { token: CareerPathLevelEntity.token(cpl => cpl.careerPath), value: model.careerPath },
      { token: CareerPathLevelEntity.token(cpl => cpl.salaryLevel), value: model.salaryLevel }
    ]
  }).then(list => list.first()), [model.careerPath, model.salaryLevel], { avoidReset: true });

  var skillGroupMap = useAPI(() => careerPathLevel && Navigator.API.fetch<CareerPathEntity>(careerPathLevel?.careerPath)
    .then(e => e.specificSkills.map(s => ({ skill: s.element.skill, group: s.element.group })).toMap(s => s.skill.id?.toString()!, s => getToString(s.group))), [careerPathLevel], { avoidReset: true });

  if (userSalary === undefined || careerPathLevel === undefined || userSkills === undefined ||
    generalSkills === undefined || skillGroupMap === undefined || maxSalaryLevel === undefined)
    return JavascriptMessage.loading.niceToString();

  const orderMap: { [key: string]: number } = generalSkills.reduce((acc, item, index) => {
    acc[item.id!] = index;
    return acc;
  }, {} as { [key: string]: number });

  const sortedGS = model.salaryLevel?.skillDegrees.sort((a, b) => {
    return orderMap[a.element.skill.id!] - orderMap[b.element.skill.id!];
  });

  var modelCtx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var mgs = sortedGS?.filter(gs => showAll ? true : !userSkills?.some(us => is(us.skill, gs.element.skill) && us.skillDegree && us.skillDegree >= gs.element.degree)).map(sd => sd.element).toMap(s => s.skill.id!);
  var mss = careerPathLevel?.skillDegrees.filter(cps => showAll ? true : !userSkills?.some(us => is(us.skill, cps.element.skill) && us.skillDegree && us.skillDegree >= cps.element.degree)).map(sd => sd.element).toMap(s => s.skill.id!);
  var missedSkills = mss ? new Map([...mgs, ...mss]) : mgs;
  var usMap = userSkills?.toMap(s => s.skill.id);
  const certificateFO: FindOptions = {
    queryName: CertificateEntity,
    filterOptions: [{ token: CertificateEntity.token(c => c.entity.skillDegrees).any().append(s => s.skill), operation: 'IsIn', value: model.skills.map(s => s.element) }]
  };

  function createTarget(targetType: PlanningTargetType, text?: string, certificate?: Lite<CertificateEntity>): void {
    var newTarget = PlanningTargetEntity.New({
      type: targetType,
      text: text,
    });
    if (targetType == "Learning" || targetType == "Experience")
      newTarget.skillDegrees = model.skills.map(s => {
        var sd = missedSkills?.get(s.element.id!)!;
        return newMListElement(SkillDegreeEmbedded.New({ skill: sd.skill, degree: sd.degree }));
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
              <EntityCombo ctx={modelCtx.subCtx(m => m.salaryLevel)} onChange={forceUpdate}
                optionHtmlAttributes={r => SalaryLevelEntity.isInstance(userSalary) && is(r?.entity, userSalary) ? { style: { fontWeight: 'bold' } } :
                  r?.entity?.id && maxSalaryLevel?.id && r.entity.id > maxSalaryLevel.id ? { style: { color: 'lightgray' } } : {}}
              />
              <div className="row">
                <div className="col-sm-6">
                  {SalaryLevelEntity.isInstance(userSalary) && user && <a className={classes('sf-line-button', "btn btn-sm input-group-text", is(userSalary, model.salaryLevel) && 'disabled')} href="#"
                    onClick={e => {
                      e.preventDefault();
                      model.salaryLevel = userSalary;
                      model.careerPath = getMixin(user, UserCareerMixin).careerPath!;
                      forceUpdate();
                    }}>{PlanningMessage.Current.niceToString()}</a>}
                </div>
                <div className="col-sm-6 text-end">
                  {nextSalaryLevel && user && <a className={classes('sf-line-button', "btn btn-sm input-group-text", is(nextSalaryLevel, model.salaryLevel) && 'disabled')} href="#"                    
                    onClick={e => {
                      e.preventDefault();
                      model.salaryLevel = nextSalaryLevel;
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
              var sd = missedSkills?.get(s.row.entity!.id!);
              return <div className='d-inline-flex'>
                {sd && <SkillDegree degree={sd.degree} skill={sd.skill} userDegree={usMap?.get(sd.skill.id)?.skillDegree ?? 0} />}
                {sd && <small className='ms-1'>{getToString(sd.skill)}</small>}
              </div>;
            }}
          />}
        </div>
        <div className="col-sm-7">
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(pl => pl.user)} readOnly helpText={SalaryLevelEntity.isInstance(userSalary) && getToString(userSalary)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(pl => pl.date)} />
            </div>
          </div>
          <EntityRepeater ctx={ctx.subCtx(pl => pl.targets)} find={false} create={false} avoidFieldSet />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 60 }}>
            <button className='sf-line-button btn btn-sm input-group-text sf-default'
              disabled={model.skills.length == 0}
              style={{ flex: 1 }}
              onClick={async e => {
                e.preventDefault();
                var cert = await Finder.find<CertificateEntity>(certificateFO);
                if (!cert)
                  return;
                createTarget(PlanningTargetType.value('Certificate'), undefined, cert);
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
                createTarget(PlanningTargetType.value('Learning'));
                forceUpdate();
              }} >
              <FontAwesomeIcon icon='plus' className='me-1' />
              <FontAwesomeIcon icon='book' color='blue' className='me-1' /> {PlanningTargetType.niceToString('Learning')}
            </button>
            <button className='sf-line-button btn btn-sm input-group-text sf-default'
              style={{ flex: 1 }}
              onClick={e => {
                e.preventDefault();
                createTarget(PlanningTargetType.value('Experience'));
                forceUpdate();
              }} >
              <FontAwesomeIcon icon='plus' className='me-1' />
              <FontAwesomeIcon icon='hammer' color='brown' className='me-1' /> {PlanningTargetType.niceToString('Experience')}
            </button>
            <button className='sf-line-button btn btn-sm input-group-text sf-default'
              style={{ flex: 1 }}
              onClick={async e => {
                e.preventDefault();
                var text = await AutoLineModal.show({
                  title: PlanningMessage.TargetText.niceToString(),
                  message: PlanningMessage.PleaseEnterTargetDescription.niceToString(),
                  propertyRoute: PlanningTargetEntity.propertyRouteAssert(t => t.text),
                  allowEmptyValue: false,
                });
                if (!text)
                  return;
                createTarget(PlanningTargetType.value('Text'), text);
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

