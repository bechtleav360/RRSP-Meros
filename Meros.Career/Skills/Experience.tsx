import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityLine, EntityTable, TypeContext, AutoLine, EntityStrip, FormControlReadonly, FormGroup, TextBoxLine } from '@framework/Lines'
import { ExperienceEntity, ExperienceMessage, SkillEntity, UserSkillEntity } from '../Meros.Career';
import { FileLine } from '@extensions/Signum.Files/Files';
import { Lite, newMListElement } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';
import { useForceUpdate } from '@framework/Hooks';
import { SkillLevelStrip } from './SkillLevelStrip';

export default function Experience(p: { ctx: TypeContext<ExperienceEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const [refreshKey, setRefreshKey] = React.useState<number>(0);


  return (
    <div>

      <div className="row">
        <div className="col-sm-8">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly={!p.ctx.value.isNew} />
          <AutoLine ctx={ctx.subCtx(s => s.company)} />
          <AutoLine ctx={ctx.subCtx(s => s.projectName)} />

          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(s => s.from)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(s => s.to)} />
            </div>
          </div>

        </div>
        <div className="col-sm-4">
          <SkillLevelStrip ctx={ctx.subCtx(a => a.usedSkills)} user={ctx.value.user} deps={[ctx.frame!.refreshCount, refreshKey]} useCurrentSkillLevel onUserSkillChange={() => setRefreshKey(a => a + 1)} />
        </div>
      </div>

      <AutoLine ctx={ctx.subCtx(s => s.description)} />
    </div>
  );


}


