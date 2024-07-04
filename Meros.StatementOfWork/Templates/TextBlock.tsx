import * as React from 'react'
import { EntityCombo, EntityLine, PropertyRoute, TypeContext, AutoLine, LineBaseProps} from '@framework/Lines'
import { StatementOfWorkEntity, StatementOfWorkMessage, StatementOfWorkServiceEntity, StatementOfWorkServiceTemplateEntity, TextBlockEntity } from '../Meros.StatementOfWork';
import { Entity, Lite, is } from '@framework/Signum.Entities';
import { StatementOfWorkClient } from '../StatementOfWorkClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { SearchValueLine } from '@framework/Search';
import { ValueBaseProps } from '@framework/Lines/ValueBase';

export default function TextBlock(p: { ctx: TypeContext<TextBlockEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 2 });

  var filterOption = StatementOfWorkServiceEntity.isLite(p.ctx.value.origin) ? undefined : { token: "Entity.Services.Any." + ctx.value.property.path, value: ctx.value };

  var sowCount = useAPI(signal => ctx.value.isNew || filterOption == undefined ? Promise.resolve(null) : Finder.getResultTable({
    queryName: StatementOfWorkEntity,
    filterOptions: [filterOption],
    groupResults: true,
    columnOptionsMode: 'ReplaceAll',
    columnOptions: [{ token: "Count" }]
  }), [])?.rows.first().columns[0] as number;

  return (
    <div>
      {sowCount > 0 && <div className="alert alert-warning">{StatementOfWorkMessage.ThisTextIsUsedInStatementOfWorksIfYouChangeItWillBeChangedEveryWhere.niceToString()}</div>}
      <div className="row mb-2">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(t => t.name)} readOnly />
          <div className="row">
            <div className="col-sm-6">
              {!ctx.value.isNew && filterOption && <SearchValueLine ctx={ctx.subCtx({ labelColumns: 6 })} findOptions={{ queryName: StatementOfWorkEntity, filterOptions: [filterOption] }} initialValue={sowCount} />}
            </div>
          </div>
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(t => t.origin)} readOnly />
          <EntityLine ctx={ctx.subCtx(t => t.property)} readOnly />
        </div>
      </div>
      <HtmlEditorLine
        ctx={ctx.subCtx(t => t.text)}
        readOnly={ctx.readOnly}
        spellCheck
      />
    </div>
  );
}

export function TextBlockLine(p: { ctx: TypeContext<TextBlockEntity | null>, origin: Lite<StatementOfWorkServiceTemplateEntity | StatementOfWorkServiceEntity> | null, propertyRoute: PropertyRoute, name: string } & LineBaseProps): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  var btnDisabled = p.ctx?.value == null || is((p.ctx as TypeContext<TextBlockEntity>).value.origin, p.origin);
  return (
    <EntityCombo ctx={p.ctx} view readOnly={p.readOnly}
      remove
      findOptions={{
        queryName: TextBlockEntity,
        filterOptions: [
          { token: TextBlockEntity.token(t => t.property.path), value: p.propertyRoute.member?.name },
          StatementOfWorkServiceTemplateEntity.isLite(p.origin) ? { token: TextBlockEntity.token(t => t.origin), value: p.origin } : { token: TextBlockEntity.token(t => t.origin), operation: 'DistinctTo', value: null},
        ]
      }}
      onChange={async e => {
        if (e.newValue && !e.newValue.isNew) {
          var textBlock = e.newValue as TextBlockEntity;
          if (!textBlock)
            return;
          if (!is(textBlock.origin, p.origin) && StatementOfWorkServiceEntity.isLite(textBlock.origin)) {
            p.ctx.value = TextBlockEntity.New({ origin: p.origin, property: textBlock.property, name: p.name, text: textBlock.text });
            p.ctx.value.modified = true;
          }
          forceUpdate();
        }
      }}
      create
      onCreate={() => {
        return StatementOfWorkClient.API.getPropertyRoute(p.propertyRoute!).then(pr => {
          if (!pr)
            return;
          return Promise.resolve(TextBlockEntity.New({ name: p.name, property: pr, origin: p.origin }));
        });
      }}
      extraButtons ={ec => !StatementOfWorkServiceTemplateEntity.isLite(p.origin) && <button className="sf-line-button input-group-text" disabled={btnDisabled} style={{ opacity: btnDisabled ? 0.3 : undefined }}
        onClick={async e => {
          e.preventDefault();

          var entity = p.ctx.value;
          if (!entity)
            return;

          var textBlock = await Navigator.view(TextBlockEntity.New({ origin: p.origin, property: entity.property, name: p.name, text: entity.text }));

          if (!textBlock)
            return;
          p.ctx.value = textBlock;
          p.ctx.value.modified = true;
          forceUpdate();
        }}
        title={StatementOfWorkMessage.CloneAndEdit.niceToString()}>
        <span>
          {/*<FontAwesomeIcon icon={"square"} />*/}
          {/*<FontAwesomeIcon icon={"pen-to-square"} transform="left-9 up-4" enableBackground="white"/>*/}
          <FontAwesomeIcon icon={"pen-to-square"} />
        </span>
      </button>}
    />
  );
}
