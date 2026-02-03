import * as React from 'react'
import { TypeContext, AutoLine, EntityTable, EntityTableColumn, ReadonlyBinding, EntityStrip, TextBoxLine, TextAreaLine, MultiValueLine } from '@framework/Lines'
import { RASCIMatrixEntity, RASCIMatrixTemplateEntity, RASCIMatrixTemplateTaskEntity, RASCIMatrixTaskRoleEmbedded, RasciFilterModel, RasciMessage, RASCIMatrixTaskEntity, RASCIRoleEntity, } from '../Meros.PlanningProject.RASCI';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { mlistItemContext } from '@framework/TypeContext';
import { JavascriptMessage, MList, getToString, is, newMListElement, toLite } from '@framework/Signum.Entities';
import { MListElementBinding } from '@framework/Reflection';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { EntityTableController } from '@framework/Lines/EntityTable';
import { KeyNames } from '@framework/Components';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { LinkButton } from '../../../../Framework/Signum/React/Basics/LinkButton';
import { RASCIClient } from '../RASCIClient';
import { PSCMessage } from '../../PSC/Meros.PlanningProject.PSC';

export default function RasciMatrix(p: { ctx: TypeContext<RASCIMatrixEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();

  const [collapsedHeaders, setCollapsedHeaders] = React.useState<Array<RASCIMatrixTaskEntity>>([]);
  const [taskHasFocus, setTaskHasFocus] = React.useState(false);

  const tableRef = React.useRef<EntityTableController<RASCIMatrixTaskEntity, undefined>>(null);
  var headerBackground = "var(--bs-secondary-bg)";

  var modelCtx = React.useMemo(() => {
    return TypeContext.root(RasciFilterModel.New()).subCtx({ labelColumns: 4 });
  }, []);

  var ctx = p.ctx.subCtx({ labelColumns: 2 });
  var rasciWidth = 4;
  var textWidth = 100 - 4 - ctx.value.roles.length * rasciWidth;

  function getHeader(item: RASCIMatrixTaskEntity) : RASCIMatrixTaskEntity | undefined {
    if(!item.isNew) {
      return ctx.value.tasks.orderByDescending(t => t.element.order).firstOrNull(t => t.element.order != null && t.element.order <= item.order && t.element.isHeader)?.element;
    } else {
      return undefined;
    }
  }
  
  function getHeaderTasks(item: RASCIMatrixTaskEntity) : Array<RASCIMatrixTaskEntity> {
    var list : Array<RASCIMatrixTaskEntity> = [];  
    var listFinished = false;    
    ctx.value.tasks.filter(t => t.element.order > item.order).forEach(t => {
      if(!listFinished){
        listFinished = t.element.isHeader;
        list.push(t.element);
      }
    });
    return list;
  }

  return (
    <div>
      <div className="row ">
        <div className="col-sm-10">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
        </div>
        <div className="col-sm-2">
          <button type="button" className="btn btn-sm btn-outline-success" style={{ float: 'right' }} onClick={e => {
            e.preventDefault();
            setTaskHasFocus(false);
            RASCIClient.API.exportRASCIToExcel(toLite(ctx.value));
          }}>
            <FontAwesomeIcon aria-hidden={true} icon="download" />{PSCMessage.ExportToExcel.niceToString()}
          </button>
        </div>
      </div>
      <fieldset>
        <legend>{RasciMessage.Filters.niceToString()}</legend>
        <div className="row ">
          <div className="col-sm-5">
            <AutoLine ctx={modelCtx.subCtx(s => s.task)} />
          </div>
          <div className="col-sm-5">
            <AutoLine ctx={modelCtx.subCtx(s => s.role)} />
          </div>
          <div className="col-sm-2">
            <button type="button" className='btn btn-sm btn-success' style={{ float: 'right' }} onClick={forceUpdate}><FontAwesomeIcon aria-hidden={true} icon="filter" /> {RasciMessage.ApplyFilter.niceToString()}</button>
          </div>
        </div>
      </fieldset>

      <fieldset>
        <EntityTable ref={tableRef} avoidFieldSet create ctx={ctx.subCtx(p => p.tasks)}
          theadClasses='sticky-top'
          createOnBlurLastRow
          firstColumnHtmlAttributes={{ style: { width: "4%", padding: 0 } }}
          filterRows={(ctxs: TypeContext<RASCIMatrixTaskEntity>[]) => ctxs.filter(tCtx => {
            var item = tCtx.value;
            if (!item.task)
              return true;

            if(modelCtx.value.task == null) {
              if(item.isHeader)
                return true;
              var header = getHeader(item);
              return !header || !collapsedHeaders.some(h => is(h, header));
            } else {
              if(item.isHeader)
                return getHeaderTasks(item).some(t => t.task.toUpperCase().contains(modelCtx.value.task!.toUpperCase()));
              
              return item.task.toUpperCase().contains(modelCtx.value.task.toUpperCase()) ;
            }
          })}
          columns={[
            {
              property: p => p.isHeader,
              cellHtmlAttributes: ectx => ({ style: { backgroundColor: ectx.value.isHeader ? headerBackground : undefined } }),
              template: ectx => <div className='d-flex align-items-center'>
                <AutoLine ctx={ectx.subCtx(r => r.isHeader)} onChange={forceUpdate} />
                {ectx.value.isHeader && <LinkButton className='ms-2' title={collapsedHeaders.some(c => is(c, ectx.value)) ? PSCMessage.Expand.niceToString() : PSCMessage.Collapse.niceToString()} style={{ visibility: modelCtx.value.task ? 'hidden' : undefined }} onClick={e => {
                  setTaskHasFocus(false);
                  setCollapsedHeaders(list => {
                    if (list.some(l => is(l, ectx.value)))
                      return [...list.filter(l => !is(l, ectx.value))];
                    return [...list, ectx.value];
                  });
                }}><FontAwesomeIcon aria-hidden={true} icon={collapsedHeaders.some(c => is(c, ectx.value)) ? "chevron-right" : "chevron-down"} /></LinkButton>}
              </div>,
              header: <div style={{ writingMode: 'vertical-lr' }}>
              <div><small>{RASCIMatrixTaskEntity.nicePropertyName(t => t.isHeader)}</small></div>
            </div>
            },            
            {
              property: p => p.task,
              header: <div className='h-100 d-flex flex-column justify-content-between' >
                <div className='d-flex justify-content-end'>
                  {RASCIMatrixTaskEntity.nicePropertyName(t => t.roles)}
                  <LinkButton className='ms-1' tabIndex={0} title={RasciMessage.ConfigRoles.niceToString()}
                    onClick={e => {
                      MessageModal.show({
                        message: <EntityStrip vertical ctx={ctx.subCtx(s => s.roles)} onChange={forceUpdate}
                          findOptions={{
                            queryName: RASCIRoleEntity,
                            filterOptions: [{ token: RASCIRoleEntity.token(p => p.domain), value: ctx.value.domain }]
                          }
                          }
                          onRemove={(role: RASCIRoleEntity) => {
                            ctx.value.tasks.filter(t => t.element.roles.some(tr => is(tr.element.role, role))).forEach(t => {
                              var element = t.element.roles.filter(tr => is(tr.element.role, role)).first();
                              t.element.roles.remove(element);
                              t.element.modified = true;
                            });
                            return Promise.resolve(true);
                          }} />,
                        title: <><FontAwesomeIcon aria-hidden={true} icon="users" />&nbsp;{RasciMessage.ConfigRoles.niceToString()} </>,
                        buttons: 'ok'
                      });
                    }}> <FontAwesomeIcon aria-hidden={true} icon="gear" /></LinkButton>
                </div>
                <div>{RASCIMatrixEntity.nicePropertyName(t => t.tasks)}</div>
              </div>,
              template: (ectx) => <AutoFocus disabled={!taskHasFocus}><TextBoxLine
                ctx={ectx.subCtx(r => r.task)}
                extraButtons={ebc => <LinkButton style={{ marginLeft: 1, marginRight: 2 }} className="sf-line-button input-group-text" title={RASCIMatrixTemplateTaskEntity.nicePropertyName(t => t.description)}
                  onClick={e => {
                    MessageModal.show({
                      message: <div>
                        <TextBoxLine ctx={ectx.subCtx(t => t.task, { formGroupStyle: 'Basic' })} />
                        <TextAreaLine ctx={ectx.subCtx(t => t.description, { formGroupStyle: 'Basic' })} />
                      </div>,
                      title: RASCIMatrixTemplateTaskEntity.nicePropertyName(t => t.description),
                      buttons: 'ok'
                    }).then(m => forceUpdate());
                  }}><FontAwesomeIcon aria-hidden={true} icon='ellipsis' /></LinkButton>}
                valueHtmlAttributes={{
                  title: ectx.value.description ?? undefined, style: { fontWeight: ectx.value.isHeader ? 'bold' : undefined },
                  onFocus:() => setTaskHasFocus(true),
                  onKeyDown: e => {
                    if (e.ctrlKey && e.key == KeyNames.enter) {
                      e.preventDefault();
                      tableRef.current!.createLastRow();
                    }
                  }
                }} /></AutoFocus>,
              headerHtmlAttributes: { style: { width: `${textWidth}%` } },
              cellHtmlAttributes: ectx => ({ style: { padding: 0, backgroundColor: ectx.value.isHeader ? headerBackground : undefined }}),
            },
            ...ctx.value.roles.filter(r => modelCtx.value.role != null ? r.element.name.toUpperCase().contains(modelCtx.value.role.toUpperCase()) : true).map<EntityTableColumn<RASCIMatrixTaskEntity, undefined>>(r => ({
              property: p => p.roles,
              header: <div style={{ writingMode: 'vertical-lr' }} title={r.element.assignedTo.map(m => getToString(m.element)).joinComma(',')}>
                <div><small>{r.element.name}</small></div>
                <div><small className='text-primary'>{r.element.assignedTo.map(m => getToString(m.element)).joinComma(',').etc(15)}</small></div>

              </div>,
              headerHtmlAttributes: { style: { width: `${rasciWidth}%` } },
              cellHtmlAttributes: ectx => ({ style: { padding: 0, backgroundColor: ectx.value.isHeader ? headerBackground : undefined } }),
              template: (ectx) => {
                if(ectx.value.isHeader)
                  return null;

                var itemContext = mlistItemContext(ectx.subCtx(r => r.roles)).singleOrNull(a => is(a.value.role, r.element));
                var mctx = itemContext ?? createElementContext(ectx.subCtx(e => e.roles), RASCIMatrixTaskRoleEmbedded.New({ role: r.element }));
                return <TextBoxLine ctx={mctx.subCtx(a => a.rASCI)} mandatory={false} formGroupHtmlAttributes={{ style: { marginLeft: 3, marginRight: 3 } }}
                  onChange={e => {
                    if (!mctx.value.rASCI) {
                      if (itemContext) {
                        ectx.value.roles.remove((itemContext.binding as MListElementBinding<RASCIMatrixTaskRoleEmbedded>).getMListElement());
                        ectx.value.modified = true;
                      }
                    } else {
                      var newVal = e.newValue as string;
                      var oldVal = e.oldValue as string;
                      var dif = newVal?.length > oldVal?.length ? (e.newValue as string).replace(e.oldValue, '').toUpperCase() : undefined;
                      if(dif && e.oldValue?.contains(dif))
                      {
                        mctx.value.rASCI = e.oldValue;
                        return;
                      }

                      if (mctx.value.rASCI.match(/[^rRaAsScCiI\s]/gm)) {
                        mctx.value.rASCI = e.oldValue;
                        return;
                      }

                      mctx.value.rASCI = mctx.value.rASCI.toUpperCase();
                      if (!itemContext) {
                        ectx.value.roles.push(newMListElement(mctx.value));
                        ectx.value.modified = true;
                      }
                    }
                    forceUpdate();
                  }}
                />
              },
            }))
          ]}
        />
      </fieldset>
    </div>
  );
}

function createElementContext(ctx: TypeContext<MList<RASCIMatrixTaskRoleEmbedded>>, embedded: RASCIMatrixTaskRoleEmbedded): TypeContext<RASCIMatrixTaskRoleEmbedded> {
  var pr = ctx.propertyRoute!.addMember("Indexer", "", true);
  return new TypeContext(ctx, undefined, pr, new ReadonlyBinding(embedded, ""));
}
