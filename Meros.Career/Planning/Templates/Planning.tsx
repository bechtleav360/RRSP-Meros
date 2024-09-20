import React from "react";
import { AutoLine, EntityCheckboxList, EntityRepeater, TypeContext } from "@framework/Lines";
import { PlanningEntity, PlanningModel } from "../Meros.Career.Planning";
import { Cryptography } from '../../Career/Cryptography'
import { getMixin, getToString, is, JavascriptMessage, Lite, newMListElement, toLite, toMList } from "@framework/Signum.Entities";
import { EntityLink } from "../../../../Framework/Signum/React/Search";
import { CareerPathEntity, CareerPathLevelEntity, SalaryLevelEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from "../../Meros.Career";
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { useAPI, useForceUpdate } from "../../../../Framework/Signum/React/Hooks";
import { SkillDegreeStrip } from "../../Skills/Training";
import { SkillDegree } from "../../Skills/SkillDegree";

export default function Planning(p: { ctx: TypeContext<PlanningEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();

  var user = useAPI(() => p.ctx.value.user === undefined ? Promise.resolve(undefined) : p.ctx.value.user === null ? Promise.resolve(null) : Navigator.API.fetch(p.ctx.value.user), [p.ctx.value.user], { avoidReset: true });

  var userSalary = Cryptography.useUserSalaryLevel(user);

  var userSkills = useAPI(() => user == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: UserSkillEntity,
    filterOptions: [{ token: UserSkillEntity.token(us => us.user), value: user }]
  }), [user, userSalary], { avoidReset: true });

  const model = React.useMemo(() => PlanningModel.New({
    salaryLevel: !SalaryLevelEntity.isInstance(userSalary) ? undefined : toLite(userSalary),
    careerPath: user ? getMixin(user, UserCareerMixin).careerPath ?? undefined : undefined,
  }), [userSalary, user]);

  var careerPathLevel = useAPI(() => user == null || model.salaryLevel == null ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: CareerPathLevelEntity,
    filterOptions: [
      { token: CareerPathLevelEntity.token(cpl => cpl.careerPath), value: getMixin(user!, UserCareerMixin).careerPath },
      { token: CareerPathLevelEntity.token(cpl => cpl.salaryLevel), value: model.salaryLevel }
    ]
  }).then(list => list.first()), [user, model.salaryLevel], { avoidReset: true });

  if (userSalary === undefined || careerPathLevel === undefined || userSkills === undefined)
    return JavascriptMessage.loading.niceToString();

  var modelCtx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var missedSkills = careerPathLevel?.skillDegrees.filter(cps => !userSkills?.some(us => is(us.skill, cps.element.skill) && us.skillDegree && us.skillDegree >= cps.element.degree)).toMap(s => s.element.skill.id, s => s.element);
  var usMap = userSkills?.toMap(s => s.skill.id);
  //model.skillDegrees = missedSkills && missedSkills.length > 0 ? missedSkills : [];
  return (
    <div>

      <div className="row">
        <div className="col-sm-3">
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(pl => pl.user)} readOnly />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(pl => pl.date)} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={modelCtx.subCtx(m => m.careerPath)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={modelCtx.subCtx(m => m.salaryLevel)} onChange={forceUpdate} />
            </div>
          </div>
          {careerPathLevel && < EntityLink lite={toLite(careerPathLevel)} />}
          {missedSkills && <EntityCheckboxList ctx={modelCtx.subCtx(m => m.skills)} formGroupHtmlAttributes={{ className: "planning-skills" }} data={Array.from(missedSkills.values()).map(s => toLite(s.skill))} columnCount={1}
            onRenderItem={s => {
              var sd = missedSkills?.get(s.row.entity!.id)!;
              return <div className='d-inline-flex'>
                {sd && < SkillDegree degree={sd.degree} skill={sd.skill} userDegree={usMap?.get(sd.skill.id)?.skillDegree ?? 0} />}
                {sd && <small className='ms-1'>{getToString(sd.skill)}</small>}
              </div>;
            }}
          />}
        </div>
        <div className="col-sm-6">
          <EntityRepeater ctx={ctx.subCtx(pl => pl.targets)} find={false} create />
        </div>
      </div>

    </div>
  );
}
