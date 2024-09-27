import React from "react";
import { AutoLine, EntityCheckboxList, EntityRepeater, TypeContext } from "@framework/Lines";
import { PlanningEntity, PlanningMessage, PlanningModel, PlanningTargetEntity, PlanningTargetType } from "../Meros.Career.Planning";
import { Cryptography } from '../../Career/Cryptography'
import { getMixin, getToString, is, JavascriptMessage, Lite, newMListElement, toLite, toMList } from "@framework/Signum.Entities";
import { EntityLink, SearchValue } from "../../../../Framework/Signum/React/Search";
import { CareerPathEntity, CareerPathRangeEntity, CertificateEntity, SalaryRangeEntity, SkillDegreeEmbedded, SkillEntity, UserCareerMixin, UserSkillEntity } from "../../Meros.Career";
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { useAPI, useForceUpdate } from "../../../../Framework/Signum/React/Hooks";
import { SkillDegree } from "../../Skills/SkillDegree";
import { SkillClient } from "../../SkillClient";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { clone } from "@framework/Reflection";
import AutoLineModal from "../../../../Framework/Signum/React/AutoLineModal";

export default function Planning(p: { ctx: TypeContext<PlanningEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();

  var user = useAPI(() => p.ctx.value.user === undefined ? Promise.resolve(undefined) : p.ctx.value.user === null ? Promise.resolve(null) : Navigator.API.fetch(p.ctx.value.user), [p.ctx.value.user], { avoidReset: true });

  var userSalary = Cryptography.useUserSalaryRamge(user);

  var generalSkills = SkillClient.useGeneralSkillEntities();

  var userSkills = useAPI(() => user == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: UserSkillEntity,
    filterOptions: [{ token: UserSkillEntity.token(us => us.user), value: user }]
  }), [user], { avoidReset: true });

  const model = React.useMemo(() => PlanningModel.New({
    salaryRange: !SalaryRangeEntity.isInstance(userSalary) ? undefined : userSalary,
    careerPath: user ? getMixin(user, UserCareerMixin).careerPath ?? undefined : undefined,
  }), [userSalary, user]);

  var carrerPathsRange = useAPI(() => user == null || model.salaryRange == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: CareerPathRangeEntity,
    filterOptions: [
      { token: CareerPathRangeEntity.token(cpl => cpl.careerPath), value: getMixin(user!, UserCareerMixin).careerPath },
      { token: CareerPathRangeEntity.token(cpl => cpl.salaryRange), value: model.salaryRange }
    ]
  }).then(list => list.first()), [user, model.salaryRange], { avoidReset: true });

  if (userSalary === undefined || carrerPathsRange === undefined || userSkills === undefined || generalSkills === undefined)
    return JavascriptMessage.loading.niceToString();

  const orderMap: { [key: string]: number } = generalSkills.reduce((acc, item, index) => {
    acc[item.id!] = index;
    return acc;
  }, {} as { [key: string]: number });

  const sortedGS = model.salaryRange?.skillDegrees.sort((a, b) => {
    return orderMap[a.element.skill.id!] - orderMap[b.element.skill.id!];
  });

  var modelCtx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var mgs = sortedGS?.filter(gs => !userSkills?.some(us => is(us.skill, gs.element.skill) && us.skillDegree && us.skillDegree >= gs.element.degree)).map(sd => sd.element).toMap(s => s.skill.id!);
  var mss = carrerPathsRange?.skillDegrees.filter(cps => !userSkills?.some(us => is(us.skill, cps.element.skill) && us.skillDegree && us.skillDegree >= cps.element.degree)).map(sd => sd.element).toMap(s => s.skill.id!);
  var missedSkills = mss ? new Map([...mgs, ...mss]) : mgs;
  var usMap = userSkills?.toMap(s => s.skill.id);

  function createTarget(targetType: PlanningTargetType, text?: string, certificate?: Lite<CertificateEntity>): void {
    ctx.value.targets.push(newMListElement(PlanningTargetEntity.New({
      type: targetType,
      text: text,
      skillDegrees: model.skills.map(s => {
        var sd = missedSkills?.get(s.element.id!)!;
        return newMListElement(SkillDegreeEmbedded.New({ skill: sd.skill, degree: sd.degree }));
      })
    })));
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
              <AutoLine ctx={modelCtx.subCtx(m => m.salaryRange)} onChange={forceUpdate} />
            </div>
          </div>
          {missedSkills && <EntityCheckboxList ctx={modelCtx.subCtx(m => m.skills)} formGroupHtmlAttributes={{ className: "planning-skills" }} data={Array.from(missedSkills.values()).map(s => toLite(s.skill))} columnCount={1}
            groupElementsBy={r => missedSkills.get(r.entity!.id!)?.skill.isGeneral ? "General Skills" : "Specific Skills"}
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
              <AutoLine ctx={ctx.subCtx(pl => pl.user)} readOnly />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(pl => pl.date)} />
            </div>
          </div>
          <EntityRepeater ctx={ctx.subCtx(pl => pl.targets)} find={false} create={false}
            extraButtons={a => <span>
              <button className='btn btn-sm btn-outline-secondary ms-2' disabled={model.skills.length == 0}
                onClick={e => {
                  e.preventDefault();
                  createTarget(PlanningTargetType.value('Certificate'));
                  forceUpdate();
                }} >
                <FontAwesomeIcon icon='plus' className='me-1' /> {PlanningTargetType.niceToString('Certificate')}
                <SearchValue findOptions={{
                  queryName: CertificateEntity,
                  filterOptions: [
                    { token: CertificateEntity.token(c => c.entity.skillDegrees).any().append(s => s.skill), operation: 'IsIn', value: model.skills.map(s => s.element) }
                  ]
                }}
                  deps={[model.skills.length]}
                  onRender={v => <small className='ms-2'>{v}</small>}
                />
              </button>
              <button className='btn btn-sm btn-outline-secondary ms-2' disabled={model.skills.length == 0}
                onClick={e => {
                  e.preventDefault();
                  createTarget(PlanningTargetType.value('Learning'));
                  forceUpdate();
                }} >
                <FontAwesomeIcon icon='plus' className='me-1' /> {PlanningTargetType.niceToString('Learning')} </button>
              <button className='btn btn-sm btn-outline-secondary ms-2' disabled={model.skills.length == 0}
                onClick={e => {
                  e.preventDefault();
                  createTarget(PlanningTargetType.value('Experience'));
                  forceUpdate();
                }} >
                <FontAwesomeIcon icon='plus' className='me-1' /> {PlanningTargetType.niceToString('Experience')} </button>
              <button className='btn btn-sm btn-outline-secondary ms-2' disabled={model.skills.length == 0}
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
                <FontAwesomeIcon icon='plus' className='me-1' /> {PlanningTargetType.niceToString('Text')} </button>
            </span>}
          />
        </div>
      </div>

    </div>
  );
}

