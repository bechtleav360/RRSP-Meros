import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityLine, EntityTable, TypeContext, AutoLine, EntityStrip, FormControlReadonly, FormGroup, TextBoxLine } from '@framework/Lines'
import { ExperienceEntity, ExperienceMessage, UserSkillEntity } from '../Meros.Career';
import { FileLine } from '@extensions/Signum.Files/Files';
import { newMListElement } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';
import { useForceUpdate } from '@framework/Hooks';

export default function Experience(p: { ctx: TypeContext<ExperienceEntity> }): React.JSX.Element {
  const ctx4 = p.ctx.subCtx({ labelColumns: 4 });
  const ctx2 = p.ctx.subCtx({ labelColumns: 2 });
  const forceUpdate = useForceUpdate();

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx4.subCtx(s => s.user)} readOnly />
        </div>
        <div className="col-sm-6">
          <EntityStrip ctx={ctx2.subCtx(s => s.usedSkills)}
            helpText={ExperienceMessage.PleaseFillOtherSkills.niceToString()}
            onAddElement={async (list, newItem) => {
            list.push(newMListElement(newItem));

            //Fire and forget
            const lite = await Finder.fetchLites({
              queryName: UserSkillEntity,
              filterOptions: [
                { token: UserSkillEntity.token(a => a.user), value: ctx2.value.user },
                { token: UserSkillEntity.token(a => a.skill), value: newItem },
              ]
            });

            if (!lite.length) {
              await Navigator.view(UserSkillEntity.New({ user: ctx2.value.user, skill: newItem }));
            }

          }} />
        </div>
      </div>


      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx4.subCtx(s => s.company)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx4.subCtx(s => s.from)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx4.subCtx(s => s.to)} />
        </div>
      </div>
      
      <AutoLine ctx={ctx2.subCtx(s => s.projectName)} />

      <AutoLine ctx={ctx2.subCtx(s => s.description)} />
    </div>
  );


}


