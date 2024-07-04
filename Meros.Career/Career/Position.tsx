import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, FormGroup } from '@framework/Lines'
import { OrganizationalUnitEntity, PositionEntity, PracticeEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { SearchControl, SearchValueLine } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { SimpleHtmlEditor } from './SalaryRange';
import { Finder } from '@framework/Finder';
import { useAPIWithReload } from '@framework/Hooks';
import { usersInPosition } from '../CarrerClient';
import { toLite } from '@framework/Signum.Entities';
import { classes } from '@framework/Globals';
import { Cryptography } from './Cryptography';

export default function Position(p: { ctx: TypeContext<PositionEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
          {ctx.value.isNew || <EncryptedSearchLine ctx={ctx} />}
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.salaryRange)} readOnly={!p.ctx.value.isNew} />
          <AutoLine ctx={ctx.subCtx(s => s.carrerPath)} readOnly={!p.ctx.value.isNew} />
        </div>
      </div>

      <SimpleHtmlEditor ctx={ctx.subCtx(a => a.description, { labelColumns: 2 })} />
    </div>
  );
}

function EncryptedSearchLine(p: { ctx: TypeContext<PositionEntity> }) {

  const globalKey = Cryptography.useGlobalKey(true);

  const [u, reload] = useAPIWithReload(() => p.ctx.value.carrerPath && usersInPosition(toLite(p.ctx.value), p.ctx.value.carrerPath, globalKey), [p.ctx.value.carrerPath, globalKey], { avoidReset: true });

  return (
    <FormGroup ctx={p.ctx} label={UserEntity.nicePluralName()}>
      {id =>
        <a href="#" id={id} className={classes("badge", u == null || u.users.length == 0 ? "bg-light" : "bg-secondary", u == null && "disabled")} onClick={async e => {
          e.preventDefault();
          if (u) {

            await Finder.explore({
              queryName: UserEntity,
              filterOptions: [{ token: UserEntity.token(a => a.entity), operation: "IsIn", value: u.users }]
            });

            reload();
          }
        }}>{u?.users.length ?? "…"} {u?.type == "carrerPath" ? " (aprox)" : null}</a>}
    </FormGroup>
  );
}
