import * as React from 'react'
import { useParams } from 'react-router-dom'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { getToString, is, JavascriptMessage, Lite, liteKey, parseLite, SearchMessage, toLite } from '@framework/Signum.Entities';
import { DomainLevel, DomainRoleEntity, IDomainEntity, MemberEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { Finder } from '@framework/Finder';
import { FontAwesomeIcon } from '@framework/Lines';
import './DomainOrganizationalChart.css';
import { parseIcon } from '@framework/Components/IconTypeahead';
import {
  DragDropContext, Draggable, Droppable, DroppableProvided, DropResult,
  DroppableStateSnapshot, DraggableProvided, DraggableStateSnapshot, ResponderProvided
} from '@hello-pangea/dnd';
import { classes } from '@framework/Globals';
import SelectorModal from '@framework/SelectorModal';
import { Operations } from '@framework/Operations';
import { LinkButton } from '@framework/Basics/LinkButton';
import { Type } from '@framework/Reflection';
import { PortfolioExtClient } from '../PortfolioExtClient';
import {
  DomainResponsibilityEntity, DomainResponsibilityGroupEntity, DomainResponsibilityLevel, DomainResponsibilityMessage, 
  MemberResponsibilityEntity, MemberResponsibilityOperation, ReportingParentQuery } from '../Responsibilities/Meros.PortfolioExt.Responsibilities';
import { ReportingParentInfo, ResponsibilitiesClient } from './ResponsibilitiesClient';
import { DomainToLevel } from '../../Meros.Project/ProjectClient';
import { DomainReportingParentEntity, DomainReportingParentOperation, PortfolioEntity } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';

const L1Background = '#faf5ff';
const L1Border = '#d8b4fe';
const DutyBackground = '#eff6ff';
const DutyBorder = '#bfdbfe';

export default function DomainOrganizationalChartPage(): React.JSX.Element | string {

  const url = useParams() as { domainKey: string };

  const forceUpdate = useForceUpdate();

  var domain = React.useMemo(() => parseLite(url.domainKey) as Lite<IDomainEntity>, [url.domainKey]);

  var membersRes = useAPI(() => Finder.fetchEntities({
    queryName: MemberResponsibilityEntity,
    filterOptions: [
      { token: MemberResponsibilityEntity.token(m => m.member.entity?.domain), value: domain },
    ]
  }), [domain]);

  var members = useAPI(() => Finder.fetchEntities({
    queryName: MemberEntity,
    filterOptions: [
      { token: MemberEntity.token(m => m.domain), value: domain },
      { token: MemberEntity.token(m => m.deleted), operation: 'DistinctTo', value: true }
    ]
  }).then(list => list.orderBy(m => `${getToString(m.role)} ${getToString(m.user)}`)), [domain]);

  var parents = useAPI(() => Finder.fetchEntities({
    queryName: DomainReportingParentEntity,
    filterOptions: [
      { token: DomainReportingParentEntity.token(m => m.child), value: domain },
    ]
  }), [domain]);

  var responsibilities = useAPI(() => Finder.fetchEntities({
    queryName: DomainResponsibilityEntity,
    filterOptions: [
      { token: DomainResponsibilityEntity.token(m => m.domainLevel), value: DomainToLevel(domain) },
    ]
  }), [domain]);

  var [groups, reloadGroups] = useAPIWithReload(() => Finder.fetchLites({
    queryName: DomainResponsibilityGroupEntity,
    filterOptions: [
      { token: DomainResponsibilityGroupEntity.token(m => m.domain), value: domain },
    ]
  }), [domain]);

  var domainRoles = useAPI(() => members && Finder.fetchEntities({
    queryName: DomainRoleEntity,
    filterOptions: [
      { token: DomainRoleEntity.token(m => m.entity), operation: 'IsIn', value: members.map(m => m.role) }
    ]
  }), [members]);

  const parentInfos = useAPI(() => ResponsibilitiesClient.API.getReportingParentsInfo(domain), [domain, parents?.length]);

  if (members === undefined || domainRoles === undefined || responsibilities === undefined || membersRes === undefined || groups === undefined || parents === undefined || parentInfos === undefined)
    return JavascriptMessage.loading.niceToString();

  const directParent = parentInfos?.singleOrNull(p => p.directParent);
  const membersMap = members.toMap(m => m.id!.toString());
  function AddMemberResponsibility(member: Lite<MemberEntity>, responsibility: Lite<DomainResponsibilityEntity>, group?: Lite<DomainResponsibilityGroupEntity>) {
    Operations.API.executeEntity(
      MemberResponsibilityEntity.New({ member: member, responsibility: responsibility, responsibilityGroup: group }),
      MemberResponsibilityOperation.Save)
      .then(pack => {
        membersRes?.push(pack.entity);
        forceUpdate();
      });
  };

  function handleDragEnd(result: DropResult, provided: ResponderProvided) {

    const { source, destination } = result;
    if (!destination || source.droppableId == destination.droppableId || source.droppableId != "members")
      return;

    var res = responsibilities?.singleOrNull(r => r.id!.toString() == destination.droppableId);
    var member = members?.single(m => m.id == source.index);
    var mbRes = membersRes?.singleOrNull(mr => is(mr.member, member) && is(mr.responsibility, res));
    if (!res || !member || mbRes)
      return;

    if (!groups) {
      AddMemberResponsibility(toLite(member!), toLite(res!));
      return;
    }

    SelectorModal.chooseLite<DomainResponsibilityGroupEntity>(DomainResponsibilityGroupEntity, groups).then(group => {
      AddMemberResponsibility(toLite(member!), toLite(res!), group);
    });
  }

  return (
    <div className='container-xl'>
      <h3 tabIndex={0} className="mb-2">{DomainResponsibilityMessage.PMFlex0OrganizationalChart.niceToString(DomainLevel.niceToString(DomainToLevel(domain)))} - {getToString(domain)}</h3>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="row align-items-start">
          <div className="col-sm-2">
            <div tabIndex={0} className='card rounded p-2 member-card-position'>
              <span className="mb-2"><FontAwesomeIcon icon='users' /> <strong className='ms-2'>{MemberEntity.nicePluralName()}</strong></span>
              <Droppable droppableId="members">
                {(provided) => (
                  <div ref={provided.innerRef} {...provided.droppableProps} className="members-scroll-container">
                    {members?.map((m, i) =>
                      <MemberCard key={i} member={m} index={m.id as number} />
                    )}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          </div>

          <div className="col-sm-10 card rounded">

            <div tabIndex={0} className='d-flex mt-2 justify-content-between'>
              <strong >{DomainResponsibilityLevel.niceToString('ManagementLevel')}</strong>
              <div><small>{DomainResponsibilityMessage.Level.niceToString()} 1</small></div>
            </div>

            <div className="row mb-4" >

              <div className="col-sm-4">
                <div className="flex-fill rounded p-2" style={{ border: `2px solid ${L1Border}`, backgroundColor: L1Background }}>
                  <div className='d-flex border-bottom mb-2 pb-2'>
                    <div className='mx-3 '>
                      <FontAwesomeIcon icon='building' />
                    </div>
                    <div tabIndex={0}>
                      <h6 className="fw-bold">{DomainResponsibilityMessage.AGB.niceToString()}</h6>
                      <div className="text-muted" style={{ fontSize: '0.75rem', fontWeight: 700 }}>{DomainResponsibilityMessage.AppropriateDecisionMakingBody.niceToString()}</div>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>{DomainResponsibilityMessage.StrategicDecisionsAndInvestments.niceToString()}</div>
                    </div>
                  </div>
                  <div tabIndex={0} className="rounded ps-2 py-2" style={{ fontSize: '0.75rem', border: `1px solid ${DutyBorder}`, backgroundColor: DutyBackground }}>{DomainResponsibilityMessage.MakesStrategicDecisions.niceToString()}</div>
                  {directParent ? <div tabIndex={0} className="dom-resp-member rounded p-2 mt-2" >
                    <div className="dom-resp-member-name">{directParent.name}</div>
                    <div className="dom-resp-member-role">{directParent.responsible}</div>
                  </div> : <small><div tabIndex={0} className='alert alert-warning mt-2'>{DomainResponsibilityMessage.ParentIsNotSet.niceToString()}</div></small>}
                </div>
              </div>
              {ProjectEntity.isLite(domain) && (
                <div className="col-sm-4">
                  <ReportingParent type={ProgramEntity} child={domain} parents={parents} parentInfos={parentInfos} onRefresh={forceUpdate} />
                </div>
              )}
              {(ProjectEntity.isLite(domain) || ProgramEntity.isLite(domain)) && (
                <div className="col-sm-4">
                  <ReportingParent type={PortfolioEntity} child={domain} parents={parents} parentInfos={parentInfos} onRefresh={forceUpdate} />
                 </div>
              )}
            </div>
            {responsibilities.orderBy(r => DomainResponsibilityLevel.values().indexOf(r.level)).groupBy(r => r.level).map((gr, i) => {
              let column = gr.elements.length >= 3 ? 3 : gr.elements.length;
              const bgColors = ['#eff6ff', '#f0fdf4', '#fffbeb', '#fff7ed'];
              const borderColors = ['#93c5fd', '#86efac', '#fcd34d', '#fdba74'];
              const levels = DomainResponsibilityLevel.values();
              return (
                <div key={gr.key} className='my-3'>
                  {<div className='w-100 my-3 text-center'><FontAwesomeIcon icon='arrow-down' /></div>}
                  <div className='d-flex my-2 justify-content-between'>
                    <strong >{DomainResponsibilityLevel.niceToString(gr.key)}</strong>
                    <div><small>{DomainResponsibilityMessage.Level.niceToString()} {DomainResponsibilityLevel.values().indexOf(gr.key) + 1}</small></div>
                  </div>

                  <div className='row'>
                    {gr.elements.map(r => <Role key={r.id} col={12 / column} responsibility={r} borderColor={borderColors[i]} bgColor={bgColors[i]} memRes={membersRes ?? []} membersMap={membersMap} onRemove={forceUpdate} />)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </DragDropContext>

      <div className="row">
        <div className="col-sm-2">
    </div>
        <div className="col-sm-10">
          <button className='btn btn-sm btn-primary my-3' onClick={e => {
            e.preventDefault();
            Finder.explore({
              queryName: DomainResponsibilityGroupEntity,
              filterOptions: [{ token: DomainResponsibilityGroupEntity.token(g => g.domain), value: domain, frozen: true }]
            }).then(() => reloadGroups());
          }}><FontAwesomeIcon icon='gear' className='me-1' />{DomainResponsibilityGroupEntity.nicePluralName()}</button>
        </div>
      </div>

    </div>
  );
}

function MemberCard(p: { member: MemberEntity, index: number }) {
  return (
    <Draggable draggableId={p.member.id?.toString()!} index={p.index} >
      {(providedDraggable: DraggableProvided, snapshotDraggable: DraggableStateSnapshot) =>
        <div className={classes("dom-resp-member rounded p-2 mb-2", snapshotDraggable.isDragging && "dragging")}
          tabIndex={0}
          ref={providedDraggable.innerRef}
          {...providedDraggable.draggableProps}
          {...providedDraggable.dragHandleProps}
        >
          <div className="dom-resp-member-name">{getToString(p.member.user)}</div>
          <div className="dom-resp-member-role">{getToString(p.member.role)}</div>
        </div>}
    </Draggable>
  );
}

function Role(p: {
  responsibility: DomainResponsibilityEntity,
  borderColor: string,
  bgColor: string,
  col: number,
  memRes: MemberResponsibilityEntity[],
  membersMap: Map<string, MemberEntity>,
  onRemove: () => void
}) {
  const [hovering, setHovering] = React.useState(false);
  var icon = parseIcon(p.responsibility.iconName);
  var members = p.memRes.filter(mr => is(mr.responsibility, p.responsibility));
  return (
    <div className={`col-sm-${p.col}`}>
      <Droppable droppableId={p.responsibility.id?.toString()!} isDropDisabled={p.responsibility.onlyOneMember && members.length > 0}>
        {(provided: DroppableProvided, snapshot: DroppableStateSnapshot) => (
          <div ref={provided.innerRef} {...provided.droppableProps} className='rounded p-2' onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
            style={{ position: 'relative', border: `2px solid ${p.borderColor}`, backgroundColor: p.bgColor }}>
            <div className='d-flex border-bottom mb-2 pb-2'>
              <div className='mx-3 '>
                {icon && <FontAwesomeIcon icon={icon} />}
              </div>
              <div>
                <h6 className="fw-bold">{p.responsibility.shortName}</h6>
                <div className="text-muted" style={{ fontSize: '0.75rem', fontWeight: 700 }}>{p.responsibility.name}</div>
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>{p.responsibility.description}</div>
                {p.responsibility.onlyOneMember && <div className="text-muted" style={{ fontSize: '0.75rem' }}>{DomainResponsibilityMessage.Max1Person.niceToString()}</div>}
              </div>
            </div>
            <div className="rounded ps-2 py-2" style={{ fontSize: '0.75rem', border: `1px solid ${DutyBorder}`, backgroundColor: DutyBackground }}>{p.responsibility.dutyDescription}</div>
            {provided.placeholder}
            {members.orderBy(mr => mr.responsibilityGroup)
              .map(m => {
                var member = p.membersMap.get(m.member.id!.toString());
                if (member == null)
                  return null;
                return <div key={m.id} className={classes("dom-resp-member rounded p-2 mt-2")} style={{ position: 'relative', display: 'flex', gap: '8px' }}>
                  <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                    <div className="dom-resp-member-name">{getToString(member.user)} {m.responsibilityGroup ? `[${getToString(m.responsibilityGroup)}]` : ''}</div>
                    <div className="dom-resp-member-role">{getToString(member.role)}
                    </div>
                  </div>
                  <div style={{ flexShrink: 0, width: '20px' }}>
                    <LinkButton href='#' title={DomainResponsibilityMessage.RemoveMemberFromRole.niceToString()}
                      style={{ display: hovering ? 'inline-block' : 'none' }}
                      onClick={e => {
                        e.preventDefault();
                        Operations.API.deleteLite(toLite(m), MemberResponsibilityOperation.Delete).then(() => {
                          p.memRes.remove(m);
                          p.onRemove();
                        });
                      }}>
                      <FontAwesomeIcon icon='xmark-circle' color='var(--bs-body) !important' />
                    </LinkButton>
                  </div>
                </div>
              })}

          </div>)}
      </Droppable>
    </div>);
}


function ReportingParent(p: {
  type: Type<ProgramEntity | PortfolioEntity>,
  child: Lite<IDomainEntity>,
  parents: DomainReportingParentEntity[],
  parentInfos: ReportingParentInfo[],
  onRefresh: () => void
}) {

  const [hovering, setHovering] = React.useState<string | undefined>(undefined);
  const queryName = p.type.typeName == ProgramEntity.typeName ? ReportingParentQuery.Programs : ReportingParentQuery.Portfolios;
  var parent = p.parentInfos.singleOrNull(pi => pi.directParent && pi.parent.EntityType == p.type.typeName)?.parent;

  return (<div className="flex-fill rounded p-2" style={{ border: `2px dashed ${L1Border}`, backgroundColor: L1Background }} >
    <div className='d-flex border-bottom mb-2 pb-2'>
      <div className='mx-3'>
        <FontAwesomeIcon icon='check-circle' />
      </div>
      <div tabIndex={0}>
        <h3 className="dom-resp-title">{p.type.niceName()}</h3>
        <h4 className="dom-resp-subtitle" >{DomainResponsibilityMessage.AdditionallyReportToTheFollowing0.niceToString(p.type.nicePluralName())}</h4>
        <p className="dom-resp-subtitle mt-2">{DomainResponsibilityMessage._0ManagementLevelOptional.niceToString(p.type.niceName())}</p>
        <p className="text-primary dom-resp-subtitle" ><em>{DomainResponsibilityMessage.OnlyActivateIfProjectStatusReportsAreToBePublished.niceToString()}</em></p>
      </div>
    </div>
    <div tabIndex={0} className="rounded ps-2 py-2"
      style={{ fontSize: '0.75rem', border: `1px solid ${DutyBorder}`, backgroundColor: DutyBackground }}>
      {DomainResponsibilityMessage.ConsolidatesProjectReportsFor0.niceToString(p.type.nicePluralName())}
    </div>
    {p.parents.filter(rp => rp.parent.EntityType == p.type.typeName)?.map((rp, i) => {
      var pi = p.parentInfos.single(pi => is(rp.parent, pi.parent) && !pi.directParent );
      return <div key={rp.id} className={classes("dom-resp-member rounded p-2 mt-2 ")}
        style={{ position: 'relative', display: 'flex', gap: '8px' }} onMouseEnter={() => setHovering(rp.id!.toString())} onMouseLeave={() => setHovering(undefined)}>
        <div style={{ flex: '1 1 auto', minWidth: 0 }}>
          <div className="dom-resp-member-name">{pi.name}</div>
          <div className="dom-resp-member-role">{pi.responsible}</div>
        </div>
        <div style={{ flexShrink: 0, width: '20px' }}>
          <LinkButton href='#' title={DomainResponsibilityMessage.RemoveParent.niceToString()}
            style={{ display: hovering == rp.id?.toString() ? 'inline-block' : 'none' }}
            onClick={e => {
              e.preventDefault();
              Operations.API.deleteLite(toLite(rp), DomainReportingParentOperation.Delete).then(() => {
                p.parents?.remove(rp);
                p.onRefresh();
              });
            }}>
            <FontAwesomeIcon icon='xmark-circle' color='var(--bs-body) !important' />
          </LinkButton>
        </div>
      </div>;
    })}
    <LinkButton title={DomainResponsibilityMessage.Add0ForReportingTo.niceToString(ProgramEntity.niceName())} onClick={e => {
      e.preventDefault();
      Finder.find({
        queryName: queryName,
        filterOptions: [
          { token: ProgramEntity.token(p => p.entity), operation: 'IsNotIn', value: [parent, ...p.parents?.filter(rp => rp.parent.EntityType == p.type.typeName).map(p => p.parent)].notNull() }
        ]
      }).then(prog => {
        if (!prog)
          return;

        Operations.API.executeEntity(
          DomainReportingParentEntity.New({ child: p.child, parent: prog as Lite<IDomainEntity> }),
          DomainReportingParentOperation.Save)
          .then(pack => {
            p.parents?.push(pack.entity);
            p.onRefresh();
          });
      });
    }} ><FontAwesomeIcon className='mt-2' icon='plus-circle' /></LinkButton>
  </div>);
}
