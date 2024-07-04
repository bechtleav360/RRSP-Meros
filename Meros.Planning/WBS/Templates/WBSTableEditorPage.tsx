import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityTable, TextBoxLine, EntityCombo } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, isMListElement, newMListElement, parseLite } from '@framework/Signum.Entities'
import { classes } from '@framework/Globals'
import { WBSClient } from '../WBSClient'
import { UserState } from '@extensions/Signum.Authorization/Signum.Authorization'
import { KeyNames } from '@framework/Components'
import { AutoFocus } from '@framework/Components/AutoFocus'
import { GraphExplorer } from '@framework/Reflection'
import { Operations } from '@framework/Operations'
import { Navigator } from '@framework/Navigator'
import { useParams } from 'react-router'
import { newLite } from '@framework/Reflection';
import { WBSItemEntity, WBSItemOperation, WBSMessage, WBSModel } from '../Meros.Planning.WBS'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'

interface Cell {
  row: number;
  column: number;
}

export default function WBSPage(): React.JSX.Element {

  const params = useParams();
  const [focusedCell, setFocusedCell] = React.useState<Cell>({ row: 0, column: 0 });
  const [isEditing, setIsEditing] = React.useState(false);
  const [refreshCount, setRefreshCount] = React.useState(0);

  const forceUpdate = useForceUpdate();

  var model = React.useMemo(() => {
    var m = WBSModel.New();
    if (params.projectId)
      m.project = newLite(ProjectEntity, params.projectId);
    return m;
  }, [params.projectId]);
  
  Navigator.useFillToString(model.project);

  const tableRef = React.useRef<HTMLTableElement>();

  var ctx = TypeContext.root(model);

  var items = useAPI(signal => model?.project == null ? Promise.resolve(null) : WBSClient.API.getWBS(model.project), [model.project, refreshCount], { avoidReset: true });

  if (items === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  items?.forEach(i => model.wBSItems.push(newMListElement(i.entity)));
  var cellClasses = "";

  const lastColumnIndex = 8;

  return (
    <div>
      <div className="row align-items-end">
        <div className="col-sm-3">
          <h3 className="my-2" style={{ color: "navy" }}>{WBSMessage.WorkBreakdownStructure.niceToString()}</h3>
        </div>
        <div className="col-sm-3">
          <AutoFocus>
            <EntityLine ctx={ctx.subCtx(m => m.project)} onChange={forceUpdate} />
          </AutoFocus>
        </div>
      </div>
      <div className={classes("mt-3")} >
        <table className="table table-bordered">
          <thead className="table-secondary">
            <tr >
              <th style={{ width: "5%" }}>{WBSMessage.Code.niceToString()}</th>
              <th style={{ width: "20%" }}>{WBSItemEntity.nicePropertyName(w => w.deliveryItem)}</th>
              <th style={{ width: "10%" }}>{WBSItemEntity.nicePropertyName(w => w.parent)}</th>
              <th style={{ width: "18%" }}>{WBSItemEntity.nicePropertyName(w => w.description)}</th>
              <th style={{ width: "5%" }}>{WBSItemEntity.nicePropertyName(w => w.estimate)}</th>
              <th style={{ width: "10%" }}>{WBSItemEntity.nicePropertyName(w => w.uncertainty)}</th>
              <th style={{ width: "10%" }}>{WBSItemEntity.nicePropertyName(w => w.skillOrArea)}</th>
              <th style={{ width: "8%" }}>{WBSItemEntity.nicePropertyName(w => w.isRoadmap)}</th>
              <th style={{ width: "5%" }}>{WBSItemEntity.nicePropertyName(w => w.isEpic)}</th>
              <th style={{ width: "8%" }}>{WBSItemEntity.nicePropertyName(w => w.isBookable)}</th>
            </tr>
          </thead>
          <tbody>
            {items?.map((item, i) => {
              var ctx = TypeContext.root(item.entity).subCtx({ formGroupStyle: 'None' });
              return (<tr key={item.entity.id} style={{ height: 1 }}>
                <th className="table-secondary">{item.entity.code}</th>
                <td style={{ height: 'inherit' }} className="p-0"><div style={{ marginLeft: ((item.level - 1) * 15) }}>
                  <GridCell item={item} isEditing={isEditing} onKeyDown={handleKeyDown} isFocused={isFocused(i, 0)} onClicked={() => onClicked(i, 0)} onFinishEditing={() => setIsEditing(false)} ctx={ctx.subCtx(i => i.deliveryItem)} /></div></td>
                <td style={{ height: 'inherit' }} className="p-0">
                  <GridCell item={item} isEditing={isEditing} onKeyDown={handleKeyDown} isFocused={isFocused(i, 1)} onClicked={() => onClicked(i, 1)} onFinishEditing={() => setIsEditing(false)} ctx={ctx.subCtx(i => i.parent)} onRefresh={() => setRefreshCount(refreshCount + 1)} /></td>
                <td style={{ height: 'inherit' }} className="p-0">                                                                                    
                  <GridCell item={item} isEditing={isEditing} onKeyDown={handleKeyDown} isFocused={isFocused(i, 2)} onClicked={() => onClicked(i, 2)} onFinishEditing={() => setIsEditing(false)} ctx={ctx.subCtx(i => i.description)} /></td>
                <td style={{ height: 'inherit' }} className="p-0">                                                                                    
                  <GridCell item={item} isEditing={isEditing} onKeyDown={handleKeyDown} isFocused={isFocused(i, 3)} onClicked={() => onClicked(i, 3)} onFinishEditing={() => setIsEditing(false)} ctx={ctx.subCtx(i => i.estimate)} /></td>
                <td style={{ height: 'inherit' }} className="p-0">                                                                                    
                  <GridCell item={item} isEditing={isEditing} onKeyDown={handleKeyDown} isFocused={isFocused(i, 4)} onClicked={() => onClicked(i, 4)} onFinishEditing={() => setIsEditing(false)} ctx={ctx.subCtx(i => i.uncertainty)} /></td>
                <td style={{ height: 'inherit' }} className="p-0">                                                                                    
                  <GridCell item={item} isEditing={isEditing} onKeyDown={handleKeyDown} isFocused={isFocused(i, 5)} onClicked={() => onClicked(i, 5)} onFinishEditing={() => setIsEditing(false)} ctx={ctx.subCtx(i => i.skillOrArea)} /></td>
                <td style={{ height: 'inherit' }} className="p-0">                                                                                    
                  <GridCell item={item} isEditing={isEditing} onKeyDown={handleKeyDown} isFocused={isFocused(i, 6)} onClicked={() => onClicked(i, 6)} onFinishEditing={() => setIsEditing(false)} ctx={ctx.subCtx(i => i.isRoadmap)} /></td>
                <td style={{ height: 'inherit' }} className="p-0">                                                                                    
                  <GridCell item={item} isEditing={isEditing} onKeyDown={handleKeyDown} isFocused={isFocused(i, 7)} onClicked={() => onClicked(i, 7)} onFinishEditing={() => setIsEditing(false)} ctx={ctx.subCtx(i => i.isEpic)} /></td>
                <td style={{ height: 'inherit' }} className="p-0">                                                                                    
                  <GridCell item={item} isEditing={isEditing} onKeyDown={handleKeyDown} isFocused={isFocused(i, 8)} onClicked={() => onClicked(i, 8)} onFinishEditing={() => setIsEditing(false)} ctx={ctx.subCtx(i => i.isBookable)} /></td>
              </tr>);
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  function isFocused(row: number, col: number): boolean {
    return row == focusedCell.row && col == focusedCell.column;
  }

  function onClicked(row: number, column: number) {
    if (row != focusedCell.row)
      saveChanges();
    setIsEditing(true);
    setFocusedCell({ row, column });
  }

  function saveChanges() {
    var entity = items?.[focusedCell.row].entity;
    if (!entity)
      return;
    if (entity.deliveryItem && GraphExplorer.hasChanges(entity)) {
      Operations.API.executeEntity(entity, WBSItemOperation.Save).then(pack => setRefreshCount(refreshCount + 1));
    }
  }

  function hasChanges() {
    var entity = items?.[focusedCell.row].entity;
    if (!entity)
      return false;
    return Boolean(entity.deliveryItem && GraphExplorer.hasChanges(entity));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (items) {
      if (isEditing) {

        if (e.key == KeyNames.enter) {
          setIsEditing(false);
          if (focusedCell.column < lastColumnIndex)
            setFocusedCell(f => ({ row: f.row, column: f.column + 1 }));
          else {
            saveChanges();
            if (focusedCell.row < items.length - 1)
              setFocusedCell(f => ({ row: f.row + 1, column: 0 }));
          }
        }
        else if (e.key == KeyNames.esc) {
          setIsEditing(false);
        }
        else if (e.key == KeyNames.tab) {
          if (focusedCell.column < lastColumnIndex)
            setFocusedCell(f => ({ row: f.row, column: f.column + 1 }));
          else if (focusedCell.row < items.length - 1)
            setFocusedCell(f => ({ row: f.row + 1, column: 0 }));
        }
      }
      else {

        if (e.key == KeyNames.arrowRight) {
          if (focusedCell.column < lastColumnIndex)
            setFocusedCell(f => ({ row: f.row, column: f.column + 1 }));
        }
        else if (e.key == KeyNames.arrowLeft) {
          if (focusedCell.column > 0)
            setFocusedCell(f => ({ row: f.row, column: f.column - 1 }));
        }
        else if (e.key == KeyNames.arrowDown) {
          if (focusedCell.row < items.length - 1 || hasChanges()) {
            saveChanges();
            setFocusedCell(f => ({ row: f.row + 1, column: f.column }));
          }
        }
        else if (e.key == KeyNames.arrowUp) {
          if (focusedCell.row > 0) {
            saveChanges();
            setFocusedCell(f => ({ row: f.row - 1, column: f.column }));
          }
        }
        else if (e.key == KeyNames.enter) {
          if (!isEditing)
            setIsEditing(true);
        }
      }
    }
  }
}

function GridCell(p: {
  ctx: TypeContext<any>,
  isFocused: boolean,
  isEditing: boolean, 
  onKeyDown: React.KeyboardEventHandler<HTMLDivElement>,
  onClicked: () => void, 
  item: WBSClient.WBSItemInfo,
  onFinishEditing: () => void,
  onRefresh?: () => void,
}) {
  var devRef = React.useRef<HTMLDivElement>(null);
  var initialValue = React.useMemo(() => p.ctx.value, []);

  React.useEffect(() => {
    if (p.isFocused && devRef.current && !p.isEditing)
      devRef.current.focus();
  }, [p.isFocused]);

  var tr = p.ctx.propertyRoute?.typeReference();
  var entity = p.item.entity;
  return (
    <div className="d-flex h-100 align-items-center justify-content-center p-1 w-100"
      tabIndex={p.isFocused ? 0 : undefined}
      ref={devRef}
      onKeyDown={p.onKeyDown} >
      <AutoFocus disabled={!(p.isFocused && p.isEditing)}>
        {tr?.isLite ? <EntityCombo ctx={p.ctx}
          formGroupHtmlAttributes={{
            style: { display: 'block', minWidth: 150 },
            autoFocus: p.isFocused,
            onClick: p.onClicked,
            onKeyDown: e => {
              if (e.key == KeyNames.esc) {
                p.ctx.value = initialValue;
              }

              if (e.key == KeyNames.enter || e.key == KeyNames.esc) {
                e.currentTarget.blur();
                p.onFinishEditing();
              }
            },
          }}
          
          findOptions={{
            queryName: WBSItemEntity,
            filterOptions: [
              { token: WBSItemEntity.token(w => w.project), value: entity.project, frozen: true },
              !entity.isNew ? { token: WBSItemEntity.token(w => w.entity), operation: 'DistinctTo', value: p.ctx.value, frozen: true } : undefined,
              !entity.isNew ? { token: WBSItemEntity.token(w => w.code), operation: 'NotStartsWith', value: entity.code, frozen: true } : undefined
            ],
            orderOptions: [{ token: WBSItemEntity.token(w => w.code), orderType: 'Ascending' }]
          }} /> :
          <AutoLine ctx={p.ctx}
            mandatory={p.isEditing && p.isFocused ? undefined : false}
            formGroupHtmlAttributes={{
              autoFocus: p.isFocused,
              onClick: p.onClicked,
              onKeyDown: e => {
                if (e.key == KeyNames.esc) {
                  p.ctx.value = initialValue;                  
                }

                if (e.key == KeyNames.enter || e.key == KeyNames.esc) {
                  e.currentTarget.blur();
                  p.onFinishEditing();
                }                
              },
            }} />}
        </AutoFocus>
    </div>
  );
}

