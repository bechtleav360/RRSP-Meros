import * as React from 'react'
import { useBlocker, useParams } from "react-router-dom"
import { TypeContext, EnumLine, EntityCombo, CheckboxLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate, useVersion } from '@framework/Hooks'
import { JavascriptMessage, Lite, getToString, is, newMListElement, parseLite, toLite } from '@framework/Signum.Entities'
import { Operations } from '@framework/Operations'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '@framework/useSignalR'
import { GraphExplorer, TypeReference, newLite } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { ValidationError } from '@framework/Services'
import { classes, softCast } from '@framework/Globals'
import './ProjectPlanner.css'
import { EventEntity, PlanBaselineEntity, PlanBaselineOperation, PlannerHelpMessage, ProjectPlanEntity, ProjectPlannerModel, ProjectPlanOperation, ProjectWorkPackageEntity, ProjectWorkPackageOperation, SavePlanModel, WorkPackageImportModel, WorkPackageMessage } from '../Meros.PlanningProject.WorkPackage'
import { CollaboratedUsers, isLockedByUser, isReadOnly, PSCClient } from '../../PSC/PSCClient'
import { PSCMessage } from '../../PSC/Meros.PlanningProject.PSC'
import MessageModal from '@framework/Modals/MessageModal'
import { WorkPackageClient } from '../WorkPackageClient'
import { WorkPackagesSummary } from './WorkPackagesSummary'
import { DateTime } from 'luxon'
import { useEffect } from 'react'
import { PlanningRoleEntity } from '../../Base/Meros.PlanningProject.Base'
import { DraggedOverInfo, ProjectPlannerRow } from './ProjectPlannerRow'
import { PLAN_HEADER_COLOR, PLAN_LINE_COLOR, PLAN_TEXT_COLOR, ProjectPlannerChart } from './ProjectPlannerChart'
import { downloadSVG } from '../../../Meros.Project/ProjectClient'
import { ProjectMessage } from '../../../Meros.Project/Meros.Project'
import { NavDropdown } from 'react-bootstrap';
import { MilestoneEntity } from '../../../Meros.Protocol/Meros.Protocol'
import { Constructor } from '@framework/Constructor'
import { LinkButton } from '@framework/Basics/LinkButton'
import DomainEntityLink from '../../../Meros.Project/Templates/DomainEntityLink'
import { OverlayTrigger, Popover } from "react-bootstrap";
import { VisualTipIcon } from '@framework/Basics/VisualTipIcon'
import { SearchVisualTip } from '@framework/Signum.Basics'
import { OverlayInjectedProps } from "react-bootstrap/esm/Overlay";
import ErrorModal from '../../../../Framework/Signum/React/Modals/ErrorModal'


export interface NodeInfo {
  node: ProjectWorkPackageEntity;
  source?: Lite<ProjectWorkPackageEntity>;
  level: number;
  newMode?: "sibling" | "child";
}

export interface ManualDateError {
  message: string;
  type: "Error" | "Warning";
  source: "Start" | "End" | "Effort" | "Role";
}

interface AllocationInfo {
  wp: ProjectWorkPackageEntity;
  amount: number;
}

interface ResourceWeeklyInfo {
  weekStart: DateTime,
  weekEnd: DateTime,
  role: PlanningRoleEntity;
  capacity: number;
  allocated: AllocationInfo[];
  remained: number;
}

export interface WPInfo {
  wp: ProjectWorkPackageEntity;
  startDate: DateTime;
  realStartDate?: DateTime;
  endDate: DateTime;
  children: WPInfo[];

  errors: ManualDateError[];

  localRow?: number;
  globalRow?: number;
  height?: number;
}

export interface PreviousVersionInfo {
  id: number;
  startDate: string | null;
  endDate: string | null;
  title: string;
  duration: number;
  progress: number;
}

export default function ProjectPlannerPage(): string | React.JSX.Element {
  const params = useParams() as { projectKey: string | undefined, projectPlanId: string | undefined };
  const forceUpdate = useForceUpdate();
  const model = React.useMemo(() => { return ProjectPlannerModel.New({ selectedView: 'Manual' }) }, []);
  const svgRef = React.useRef<SVGSVGElement>(null);

  const [version, updateVersion] = useVersion();

  const [expandedNodes, setExpandedNodes] = React.useState<number[]>([]);
  const divRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (divRef.current) {

      const observer = new ResizeObserver((entries) => {
        for (let entry of entries) {
          updateVersion();
        }
      });

      observer.observe(divRef.current);

      return () => {
        observer.disconnect();
      };
    }
  }, [divRef?.current]);

  const projectLite = React.useMemo(() => parseLite(params.projectKey!), [params.projectKey]);
  Navigator.useFillToString(projectLite);

  const [projectPlan, reloadProjectPlan] = useAPIWithReload(() => Navigator.API.fetch(newLite(ProjectPlanEntity, params.projectPlanId!)), [params.projectPlanId]);

  const [draggedNode, setDraggedNode] = React.useState<ProjectWorkPackageEntity | undefined>(undefined);
  const [draggedOver, setDraggedOver] = React.useState<DraggedOverInfo | undefined>(undefined);

  const [isInfoExpanded, setIsInfoExpanded] = React.useState(true);
  const [focused, setFocused] = React.useState<Lite<ProjectWorkPackageEntity> | undefined>(undefined);
  var hasWriteAccess = React.useMemo(() => ProjectWorkPackageEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);

  const collator = React.useMemo(() => new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }), []);
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: NodeInfo[] | null) => Finder.fetchEntities({
    queryName: ProjectWorkPackageEntity,
    filterOptions: [
      { token: ProjectWorkPackageEntity.token(p => p.entity.projectPlan), value: projectPlan },
    ],
  }).then(list => {

    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var nodeInfoList = list.map(n => softCast<NodeInfo>({ node: n, level: n.routeId?.match(/\./g)!.length ?? 1 }));

    var modifiedNodes = oldData?.filter(c => !c.node.isNew && (c.node.modified || (c.node.mixins && Object.values(c.node.mixins).some(m => m.modified))) && c.node.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = nodeInfoList.singleOrNull(d => d.node.id == oldItem.node.id)?.node;
      if (newItem) {
        newItem.title = oldItem.node.title;
        newItem.parent = oldItem.node.parent;
        newItem.description = oldItem.node.description;
        newItem.purpose = oldItem.node.purpose;
        newItem.requirements = [...oldItem.node.requirements];
        newItem.minimumEffort = oldItem.node.minimumEffort;
        newItem.riskDrivenEffort = oldItem.node.riskDrivenEffort;
        newItem.plannedEffort = oldItem.node.plannedEffort;
        newItem.assignedTo = oldItem.node.assignedTo;
        newItem.deliverables = [...oldItem.node.deliverables];
        newItem.prerequisites = [...oldItem.node.prerequisites];
        newItem.risks = [...oldItem.node.risks];
        newItem.type = oldItem.node.type;
        newItem.sprintNumber = oldItem.node.sprintNumber;
        newItem.weekNumber = oldItem.node.weekNumber;
        newItem.mixins = structuredClone(oldItem.node.mixins);
        newItem.error = structuredClone(oldItem.node.error);
        newItem.saving = oldItem.node.saving;
        newItem.modified = true;
      }
    });

    if (hasWriteAccess) {
      var prevNewNode = oldData?.singleOrNull(g => Boolean(g.node.isNew) && g.newMode == null);
      var newNode = prevNewNode && prevNewNode.node.saving != 'saved' ? prevNewNode.node :
        ProjectWorkPackageEntity.New({ projectPlan: toLite(projectPlan!) });
      nodeInfoList.push({ node: newNode, level: 1 });
    }

    var prevSibling = oldData?.singleOrNull(g => g.node.saving != 'saved' && Boolean(g.node.isNew) && g.newMode == 'sibling');
    if (hasWriteAccess && prevSibling) {
      let sn = nodeInfoList.singleOrNull(n => is(n.node, prevSibling?.source));
      if (sn) {
        let index = nodeInfoList.indexOf(sn);
        if (index && index != -1)
          nodeInfoList.insertAt(index + 1, prevSibling);
      }
    }

    var prevChild = oldData?.singleOrNull(g => g.node.saving != 'saved' && Boolean(g.node.isNew) && g.newMode == 'child');
    if (hasWriteAccess && prevChild) {
      let sn = nodeInfoList.singleOrNull(n => is(n.node, prevChild?.source));
      if (sn) {
        let index = nodeInfoList.indexOf(sn);
        if (index && index != -1)
          nodeInfoList.insertAt(index + 1, prevChild);
      }
    }
    return nodeInfoList;
  }), [projectPlan?.id], { avoidReset: true });
  const baseline = useAPI(() => model.compareWith == null || model.selectedView != 'Baseline' ? Promise.resolve(null) : Navigator.API.fetch(model.compareWith),
    [model.compareWith, model.selectedView], { avoidReset: true });

  const [previousVersion, reloadPreviousVersion] = useAPIWithReload(() => baseline && Finder.getResultTableTyped({
    queryName: ProjectWorkPackageEntity,   
    filterOptions: [      
      { token: ProjectWorkPackageEntity.token(p => p.entity.projectPlan), value: projectPlan },      
    ],
    systemTime: {
      mode: 'AsOf',
      startDate: baseline.date
    }
  }, {
    id: ProjectWorkPackageEntity.token(wp => wp.id),
    startDate: ProjectWorkPackageEntity.token(wp => wp.entity.startDate),
    endDate: ProjectWorkPackageEntity.token(wp => wp.entity.endDate),
    title: ProjectWorkPackageEntity.token(wp => wp.title),
    effectiveDuration: ProjectWorkPackageEntity.token(wp => wp.entity.effectiveDuration),
    progress: ProjectWorkPackageEntity.token(wp => wp.entity.progress),
  }).then(list => list.toMap(l => l.id as number, l => softCast < PreviousVersionInfo >({
    id: l.id as number,
    startDate: l.startDate,
    endDate: l.endDate,
    title: l.title,
    duration: l.effectiveDuration,
    progress: l.progress
  }))), [baseline], { avoidReset: true });

  const [viewStartDate, setViewStartDate] = React.useState<DateTime>();
  const [viewEndDate, setViewEndDate] = React.useState<DateTime>();

  const planStartDate = React.useMemo(() => {
    if (projectPlan == null)
      return null;
    return projectPlan?.startDate ? DateTime.fromISO(projectPlan.startDate, { zone: 'utc' }).startOf('day') : DateTime.now().toUTC().startOf('day');
  }, [projectPlan?.startDate]);

  var planningRoles = useAPI(() => projectPlan && Finder.fetchEntities({
    queryName: PlanningRoleEntity,
    filterOptions: [{ token: PlanningRoleEntity.token(wp => wp.project), value: projectPlan.project }]
  }), [projectPlan]);

  var resources = React.useMemo(() => {
    if (!planStartDate || !planningRoles)
      return null;
    var weeks: DateTime[] = [];
    let maxDurationByWeek = 52 * 15;
    for (var i = 0; i < maxDurationByWeek; i++)
      weeks.push(planStartDate.plus({ 'week': i }));

    var rwi: ResourceWeeklyInfo[] = [];
    weeks.forEach(w => {
      planningRoles?.forEach(pr => {
        rwi.push(softCast<ResourceWeeklyInfo>({ weekStart: w, weekEnd: w.plus({ 'week': 1 }), allocated: [], role: pr, capacity: pr.capacityPerWeek, remained: pr.capacityPerWeek }));
      })
    });

    return rwi;
  }, [planStartDate, nodes, model.earliestPossibleEnd, planningRoles]);

  const wpInfos = useAPI(() => {

    let wpiList = new Map<number | string, WPInfo>();

    if (nodes == null || projectPlan == null || planStartDate == null)
      return null;

    const workPackagesMap = nodes.filter(n => !n.node.isNew).toMap(a => a.node.id!, a => a.node);

    function nodeAndParentsPrerequisities(wp: ProjectWorkPackageEntity) {

      var result: ProjectWorkPackageEntity[] = [];
      var c: ProjectWorkPackageEntity | null = wp;
      while (c != null) {
        result.push(...c.prerequisites.map(l => workPackagesMap.get(l.element.id!)!));
        c = c.parent == null ? null : workPackagesMap.get(c.parent.id!)!;
      }

      return result;
    }

    interface SprintWeek {
      sprint: number;
      week: number
    }

    function nodeAndParentsSprintNumber(wp: ProjectWorkPackageEntity): SprintWeek {

      var result: SprintWeek = { sprint: 0, week: 1 };
      var c: ProjectWorkPackageEntity | null = wp;
      while (c != null) {
        if (c.sprintNumber && c.sprintNumber > result.sprint) {
          result.sprint = c.sprintNumber;
          result.week = c.weekNumber ?? 1;
        }
        c = c.parent == null ? null : workPackagesMap.get(c.parent.id!)!;
      }

      return result;
    }

    function calculateInfo(wp: ProjectWorkPackageEntity, infoMap: Map<number | string, WPInfo>) {
      var ignoreRisk = model.earliestPossibleEnd;
      if (infoMap.has(wp.id!) || (!ignoreRisk && wp.plannedEffort == null) || (ignoreRisk && wp.minimumEffort == null))
        return;

      let prerequisites = nodeAndParentsPrerequisities(wp).filter(n => ignoreRisk ? n.minimumEffort != null : n.plannedEffort != null);
      prerequisites.forEach(pre => calculateInfo(pre, infoMap));

      var children = nodes!.filter(n => is(n.node.parent, wp) && (ignoreRisk ? n.node.minimumEffort != null : n.node.plannedEffort != null)).map(n => n.node);
      children.forEach(child => calculateInfo(child, infoMap));

      let sprintNumber = nodeAndParentsSprintNumber(wp);
      let sprintStartDate = (sprintNumber.sprint && projectPlan!.weeksPerSprint ? planStartDate!.plus({ week: (sprintNumber.sprint - 1) * projectPlan!.weeksPerSprint! + (sprintNumber.week - 1) }) : planStartDate!);
      let lastPrerequisiteEndDate = prerequisites.max(pre => infoMap.get(pre.id!)!.endDate) ?? sprintStartDate;

      if (children.length > 0) {
        let minChildStartDate = children.min(child => infoMap.get(child.id!)!.startDate)!;
        let maxChildEndDate = children.max(child => infoMap.get(child.id!)!.endDate)!;
        infoMap.set(wp.id!, { wp: wp, startDate: minChildStartDate, endDate: maxChildEndDate, children: children.map(c => infoMap.get(c.id!)!), errors: children.flatMap(c => infoMap.get(c.id!)!.errors) });
      }
      else {
        let wpStartDate = DateTime.max(sprintStartDate, lastPrerequisiteEndDate);
        let realStartDate: DateTime | undefined = undefined;
        let errors: ManualDateError[] = [];
        let effort = ignoreRisk ? wp.minimumEffort! : wp.plannedEffort!;

        if (effort == 0) // milestone
        {
          if (wp.prerequisites.length == 0 && wp.startDate && wp.startDate == wp.endDate) {
            let date = DateTime.fromISO(wp.startDate, { zone: 'utc' });
            infoMap.set(wp.id!, { wp: wp, startDate: date, endDate: date, children: [], errors: [] });
          }
          else
            infoMap.set(wp.id!, { wp: wp, startDate: wpStartDate, endDate: wpStartDate, children: [], errors: [] });
        } else if (wp.assignedTo != null && resources?.some(r => is(r.role, wp.assignedTo))) {
          let unAllocated = effort;
          let week = wpStartDate;
          while (unAllocated > 0) {

            let weekResource = resources.filter(r => week >= r.weekStart && week < r.weekEnd && is(r.role, wp.assignedTo) && r.remained > 0).singleOrNull();
            if (weekResource) {
              if (!realStartDate)
                realStartDate = plusWorkingDays(week, weekResource.allocated.filter(r => !prerequisites.some(pre => is(pre, r.wp))).sum(r => r.amount)! * 5 / weekResource.capacity)!;

              let remainedCapacity = weekResource.remained;

              if (unAllocated <= remainedCapacity) {

                weekResource.allocated.push({ wp: wp, amount: unAllocated });
                weekResource.remained -= unAllocated;
                let duration = roundUpToNearestHalf(weekResource.allocated.filter(r => !prerequisites.some(pre => is(pre, r.wp))).sum(r => r.amount)! * 5 / weekResource.capacity);
                let wpEndDate = plusWorkingDays(week, duration)!;
                infoMap.set(wp.id!, { wp: wp, startDate: wpStartDate, realStartDate: realStartDate.equals(wpStartDate) ? undefined : realStartDate, endDate: wpEndDate, children: [], errors: errors });
                unAllocated = 0;

              } else if (remainedCapacity > 0) {

                weekResource.allocated.push({ wp: wp, amount: remainedCapacity });
                weekResource.remained = 0;
                unAllocated -= remainedCapacity;

              }
            }

            week = week.plus({ week: 1 });
          } // end of while
        } else {
          // role is not assigned
          errors.push({ message: WorkPackageMessage.For0RoleIsNotAssigned.niceToString(wp.routeId), type: 'Warning', source: 'Role' });
          infoMap.set(wp.id!, { wp: wp, startDate: wpStartDate, endDate: plusWorkingDays(wpStartDate, effort)!, children: [], errors: errors });
        }
      }
    }

    nodes.filter(wp => wp.node.parent == null && !wp.node.isNew).forEach(wp => calculateInfo(wp.node, wpiList));

    var dateFormat = "dd.MM.yyyy HH:mm";
    wpiList.forEach(wpInfo => {
      var planS = DateTime.fromISO(projectPlan!.startDate, {zone: 'utc'});
      var planE = DateTime.fromISO(projectPlan!.endDate, {zone: 'utc'});
      var wp = wpInfo.wp;
      var wpS = wp.startDate ? DateTime.fromISO(wp.startDate, {zone: 'utc'}) : null;
      var wpE = wp.endDate ? DateTime.fromISO(wp.endDate, {zone: 'utc'}) : null;
      var errors = wpInfo.errors;

      if (!wpS)
        errors.push({ message: WorkPackageMessage.ErrorStartDateIsNotSetCalculatedValueIs0.niceToString(wpInfo.startDate.toFormat(dateFormat)), source: 'Start', type: 'Error' });
      else if (wpS < planS)
        errors.push({ message: WorkPackageMessage.ErrorStartDateIsSmallerThanPlanStartDate0.niceToString(planS.toFormat(dateFormat)), source: 'Start', type: 'Error' });
      else if (wpS < wpInfo.startDate)
        errors.push({ message: WorkPackageMessage.WarningStartDateIsSmallerThan0.niceToString(wpInfo.startDate.toFormat(dateFormat)), source: 'Start', type: 'Warning' });
      else if (wpS > wpInfo.startDate)
        errors.push({ message: WorkPackageMessage.WarningStartDateIsBiggerThan0.niceToString(wpInfo.startDate.toFormat(dateFormat)), source: 'Start', type: 'Warning' });

      if (!wpE)
        errors.push({ message: WorkPackageMessage.ErrorEndDateIsNotSetCalculatedValueIs0.niceToString(wpInfo.endDate.toFormat(dateFormat)), source: 'End', type: 'Error' });
      else if (wpE > planE)
        errors.push({ message: WorkPackageMessage.ErrorEndDateIsBiggerThanPlanEndDate0.niceToString(planE.toFormat(dateFormat)), source: 'End', type: 'Error' });
      else if (wpE > wpInfo.endDate)
        errors.push({ message: WorkPackageMessage.WarningEndDateIsBiggerThan0.niceToString(wpInfo.endDate.toFormat(dateFormat)), source: 'End', type: 'Warning' });
      else if (wpE < wpInfo.endDate)
        errors.push({ message: WorkPackageMessage.ErrorEndDateCanNotBeSmallerThan0.niceToString(wpInfo.endDate.toFormat(dateFormat)), source: 'End', type: 'Error' });
    });

    return wpiList;
  }, [resources], { avoidReset: true });

  React.useEffect(() => {

    if (model.selectedView == 'Manual') {
      if (!nodes)
        return;

      let sDate = DateTime.fromISO(nodes.min(n => n.node.startDate)!, { zone: 'utc' }).startOf('day').minus({ 'week' : 1}).startOf('week');
      if (!sDate.isValid && planStartDate && (!viewStartDate || planStartDate < viewStartDate))
        setViewStartDate(planStartDate.startOf('day').minus({ 'week': 1 }).startOf('week'));

      if (sDate.isValid && (!viewStartDate || sDate < viewStartDate))
        setViewStartDate(sDate);

      let eDate = DateTime.fromISO(nodes.max(n => n.node.endDate)!, { zone: 'utc' }).endOf('week');

      if (!eDate.isValid && planStartDate) {
        let endDate = sDate.isValid ? sDate.plus({ month: 2 }) : planStartDate.plus({ month: 1 });
        if (!viewEndDate || endDate > viewEndDate)
          setViewEndDate(endDate.endOf('week'));
      }
      if (eDate.isValid && (!viewEndDate || eDate > viewEndDate))
        setViewEndDate(eDate);

    }
    else if (model.selectedView == 'Effort') {

      if (!wpInfos || !planStartDate)
        return;

      if (!viewStartDate || planStartDate < viewStartDate)
        setViewStartDate(planStartDate.startOf('day').minus({ 'week': 1 }).startOf('week'));

      let endDate = wpInfos.size > 0 ? Array.from(wpInfos.values()).max(wpi => wpi.endDate)! : planStartDate.plus({ month: 1 });
      if (!viewEndDate || endDate > viewEndDate)
        setViewEndDate(endDate.endOf('week'));
    }
    else if (model.selectedView == 'Baseline') {
      if (!nodes || !previousVersion)
        return;

      let prevWP = Array.from(previousVersion.values()).filter(pwp => nodes.some(n => n.node.id == pwp.id));

      let sDate = DateTime.fromISO(nodes.min(n => n.node.startDate)!, { zone: 'utc' }).startOf('day').minus({ 'week': 1 }).startOf('week');
      let prevSDate = DateTime.fromISO(prevWP.min(n => n.startDate)!, { zone: 'utc' }).startOf('day').minus({ 'week': 1 }).startOf('week');
      let minDate = DateTime.min(sDate, prevSDate);
      if (!minDate.isValid && planStartDate && (!viewStartDate || planStartDate < viewStartDate))
        setViewStartDate(planStartDate.startOf('day').minus({ 'week': 1 }).startOf('week'));

      if (minDate.isValid && (!viewStartDate || minDate < viewStartDate))
        setViewStartDate(minDate);

      let eDate = DateTime.fromISO(nodes.max(n => n.node.endDate)!, { zone: 'utc' }).endOf('week');
      let prevEDate = DateTime.fromISO(prevWP.max(n => n.endDate)!, { zone: 'utc' }).endOf('week');
      let maxDate = DateTime.max(prevEDate, eDate);

      if (!maxDate.isValid && planStartDate) {
        let endDate = minDate.isValid ? minDate.plus({ month: 2 }) : planStartDate.plus({ month: 1 });
        if (!viewEndDate || endDate > viewEndDate)
          setViewEndDate(endDate.endOf('week'));
      }
      if (maxDate.isValid && (!viewEndDate || maxDate > viewEndDate))
        setViewEndDate(maxDate);
    }
  }, [nodes, wpInfos, previousVersion, model.selectedView, planStartDate]);

  var newNode = React.useMemo(() => nodes?.single(n => n.node.isNew && n.newMode == null).node, [nodes]);
  React.useEffect(() => {
    if (newNode && focused && focused.id == null)
      setFocused(toLite(newNode, true));
  }, [newNode?.temporalId]);

  const user = toLite(AppContext.currentUser! as UserEntity);
  const hubKey = `ProjectPlan${params.projectPlanId}`;

  const signalRConnection = useSignalRConnection("/api/wphub");
  const [connections, reloadConnections] = useAPIWithReload(() => signalRConnection && signalRConnection.state == HubConnectionState.Connected ?
    signalRConnection?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [signalRConnection?.state, hubKey], { avoidReset: true });

  useBeforeUnload(Boolean(nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise))));
  useLooseChanges(Boolean(nodes?.some(a => (a.node.saving == "error" || a.node.saving instanceof Promise))));

  useSignalRGroup(signalRConnection, {
    enterGroup: co => co.send("EnterPlanner", hubKey, user),
    exitGroup: co => co.send("ExitPlanner", hubKey),
    deps: []
  });

  useSignalRCallback(signalRConnection, "ReloadNodes", () => {
    reloadNodes();
    reloadProjectPlan();
  }, []);

  useSignalRCallback(signalRConnection, "UsersChanged", () => reloadConnections(), []);

  if (connections === undefined || nodes === undefined || projectPlan == undefined || model === undefined || resources === undefined ||
    wpInfos === undefined || planStartDate === undefined || baseline === undefined || previousVersion === undefined)
    return JavascriptMessage.loading.niceToString();

  var focusedNode = nodes?.singleOrNull(n => is(n.node, focused))?.node;
  const modelCtx = TypeContext.root<ProjectPlannerModel>(model);
  var isMobile = window.innerWidth < 768;

  function handleFocus(node: ProjectWorkPackageEntity) {

    if (!hasWriteAccess)
      return;

    var readOnly = isReadOnly(node, connections ?? []);
    var lockedByMe = isLockedByUser(node, connections ?? []);

    if (is(focusedNode, node) && (lockedByMe || readOnly))
      return;

    if (focusedNode && !is(focusedNode, node)) {
      var nodeInfo = nodes!.singleOrNull(n => is(n.node, focused));
      if (nodeInfo) {
        if (nodeInfo.newMode != null && nodeInfo.node.title == null) {
          nodes!.remove(nodeInfo);
        }
        else {
          handleSaveAndRemoveLock(nodeInfo);
        }
      }
    }

    setFocused(toLite(node, node.isNew));

    if (!(node.isNew || readOnly)) {
      signalRConnection?.send("AddLock", hubKey, toLite(node));
    }

  }

  function handleSaveAndRemoveLock(ni: NodeInfo) {
    var node = ni.node;
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;

    if (typeof saving == "object")
      return;

    if (node.isNew || GraphExplorer.hasChanges(cloned)) {
      node.saving = Operations.API.executeEntity(cloned, ni.newMode == 'sibling' ? ProjectWorkPackageOperation.CreateSibling : ProjectWorkPackageOperation.Save,
        ni.newMode == 'sibling' ? ni.source : null).then(g => {
          nodes!.filter(n => n.source && is(n.source, node)).forEach(n => n.source = toLite(g.entity));
          node.saving = "saved";
          forceUpdate();
          if (lite.id) {
            signalRConnection?.send("RemoveLock", hubKey, lite);
          }
        }, error => {
          if (error instanceof ValidationError) {
            GraphExplorer.setModelState(node, error.modelState, "");
          }
          else {
            ErrorModal.showErrorModal(error);
          }
          node.saving = "error";
          forceUpdate();
        });
    } else {
      if (node.modified)
        node.modified = false;
      signalRConnection?.send("RemoveLock", hubKey, lite);
    }
  }

  function ChartHelp(p: {injected: OverlayInjectedProps }): React.ReactElement {
    return (
      <Popover id="popover-basic" {...p.injected} style={{ ...p.injected.style, minWidth: 800 }}>
        <Popover.Header as="h3"><strong>{PlannerHelpMessage.ControlHelp.niceToString()}</strong></Popover.Header>
        <Popover.Body>
          <div className="my-2"><strong>{PlannerHelpMessage.TimeLine.niceToString()}</strong></div>
          <p>{PlannerHelpMessage.TimeLineDisplayIntro0.niceToString().formatHtml(<kbd>Zoom</kbd>)}</p>
          <div className="my-2"><strong>{PlannerHelpMessage.ControllingTheTimeline.niceToString()}</strong></div>
          <div className="my-3"><strong>{PlannerHelpMessage.ChangingTheView.niceToString()}</strong></div>
          <p>{PlannerHelpMessage.TheTimeLineViewCanBeAdjustedUsingThe0Function.niceToString().formatHtml(<kbd>Zoom</kbd>)}
            <ul>
              <li>{PlannerHelpMessage.TimeLineZoomingIn0.niceToString().formatHtml(<strong>{PlannerHelpMessage._0In.niceToString(PlannerHelpMessage.Zooming.niceToString())}</strong>)}</li>
              <li>{PlannerHelpMessage.TimeLineZoomingOut0.niceToString().formatHtml(<strong>{PlannerHelpMessage._0Out.niceToString(PlannerHelpMessage.Zooming.niceToString())}</strong>)}</li>
            </ul>
          </p>
          <div className="my-3"><strong>{PlannerHelpMessage.MovingTheTimeline.niceToString()}</strong></div>
          <p>{PlannerHelpMessage.TimeLineMoveHorizontally.niceToString()}</p>
          <div className="my-2"><strong>{PlannerHelpMessage.AdditionalElements.niceToString()}</strong></div>
          <p>{PlannerHelpMessage.MilestonesAndEventsCanAlsoBeVisualizedOnTheTimeline.niceToString()}
            <ul>
              <li>{PlannerHelpMessage.EventsAreDisplayedBelowTheTimelineAndHighlightedByALineMarkingInTheCorrespondingTimePeriod.niceToString()}</li>
              <li>{PlannerHelpMessage.MileStoneFlag.niceToString()}</li>
            </ul>
          </p>
          <p>{PlannerHelpMessage.TimeLineEnlarge0Reduce1.niceToString().formatHtml(<FontAwesomeIcon aria-hidden={true} icon="chevron-double-left" />, <FontAwesomeIcon aria-hidden={true} icon="chevron-double-right" />)}</p>
        </Popover.Body>
      </Popover>
    );
  }

  return (
    <div>
      <h3>
        <DomainEntityLink lite={projectLite} />
        <FontAwesomeIcon aria-hidden={true} className='mx-2' icon='chevron-right' />
        <LinkButton
          title={undefined}
          onClick={e => {
          Navigator.view(projectPlan).then(plan => reloadProjectPlan());
          }}>{projectPlan?.name ?? ProjectWorkPackageEntity.nicePluralName()}</LinkButton>
      </h3>
      <div className="d-flex my-2 align-items-center">
        <div className="col-sm-2">
          {model.selectedView == 'Baseline' && <EntityCombo ctx={modelCtx.subCtx(m => m.compareWith, { labelColumns: 6 })}
            onChange={forceUpdate}
            findOptions={{
              queryName: PlanBaselineEntity,
              filterOptions: [{ token: PlanBaselineEntity.token(b => b.projectPlan), value: projectPlan }],
              orderOptions: [{ token: PlanBaselineEntity.token(b => b.date), orderType: 'Descending' }]
            }}
          />}
        </div>
        <div className="col-sm-10 p-0 d-flex justify-content-end align-items-center">
          <CollaboratedUsers connections={connections} />
          {projectPlan?.planUpdatedOn && <span
            title={`${getToString(projectPlan.planUpdatedBy)} \n ${DateTime.fromISO(projectPlan.planUpdatedOn).toLocaleString(DateTime.DATETIME_MED)}`}>
            {WorkPackageMessage.LastChanges0.niceToString(DateTime.fromISO(projectPlan.planUpdatedOn).toRelative())}
          </span>}
          {model.selectedView == 'Effort' && <div className='mx-2'><CheckboxLine ctx={modelCtx.subCtx(m => m.earliestPossibleEnd)} inlineCheckbox onChange={forceUpdate} /></div>}
          <NavDropdown title={WorkPackageMessage.Options.niceToString()} className="mx-3" >
            {nodes && <NavDropdown.Item onClick={e => {
              e.preventDefault();
              MessageModal.show({
                title: WorkPackageMessage.Summary.niceToString(),
                message: <WorkPackagesSummary workPackages={nodes.map(n => n.node)} projectPlan={projectPlan} />,
                size: 'lg',
                style: 'info',
                buttons: 'ok'
              })
            }}>
              {WorkPackageMessage.Summary.niceToString()}
            </NavDropdown.Item>}
            <NavDropdown.Divider />
            <NavDropdown.Item onClick={async e => {
              e.preventDefault();
              var events = await Finder.findMany<EventEntity>({
                queryName: EventEntity,
                filterOptions: [
                  { token: EventEntity.token(a => a.project), value: projectPlan.project, frozen: true },
                  { token: EventEntity.token(a => a.entity), operation: 'IsNotIn', value: projectPlan.events.map(a => a.element), frozen: true }
                ]
              });
              if (!events || events.length == 0)
                return;

              events.forEach(a => projectPlan.events.push(newMListElement(a)));
              await Operations.API.executeEntity(projectPlan, ProjectPlanOperation.Save);
              reloadProjectPlan();
            }}>
              {EventEntity.nicePluralName()}
            </NavDropdown.Item>
            {nodes && <NavDropdown.Item onClick={async e => {
              e.preventDefault();
              var milestones = await Finder.findMany<MilestoneEntity>({
                queryName: MilestoneEntity,
                filterOptions: [
                    { token: MilestoneEntity.token(a => a.domain), value: projectPlan.project, frozen: true },
                    { token: MilestoneEntity.token(a => a.entity), operation: 'IsNotIn', value: nodes.map(n => n.node.milestone!).notNull(), frozen: true }
                ]
              });
              if (!milestones || milestones.length == 0)
                return;

              await Operations.API.constructFromMany(milestones, ProjectWorkPackageOperation.CreateMilestones, toLite(projectPlan));
              reloadNodes();
            }}>
              {MilestoneEntity.nicePluralName()}
            </NavDropdown.Item>}
            <NavDropdown.Divider />
            <NavDropdown.Item onClick={() => handleDownloadChartClick(svgRef, nodes, expandedNodes, projectPlan)}>
              <FontAwesomeIcon aria-hidden={true} icon="download" className="me-1" />{ProjectMessage.DownloadChart.niceToString()}
            </NavDropdown.Item>
            <NavDropdown.Item onClick={async e => {
              e.preventDefault();
              var model = await Navigator.view(WorkPackageImportModel.New({ projectPlan: toLite(projectPlan) }));

              if (!model)
                return;

              var res = await WorkPackageClient.API.importFromExcel(model);
              await MessageModal.show({
                size: 'lg',
                title: "Import result",
                message: <div className='p-2'>
                  {res.importedCount > 0 && <div className='alert alert-success'>{PSCMessage._0RowsWereImported.niceToString(res.importedCount)}</div>}
                  {res.alreadyExistsCount > 0 && <div className='alert alert-warning'> {PSCMessage._0RowsAlreadyExistAndAreNotImported.niceToString(res.alreadyExistsCount)}</div>}
                  {res.errorCount > 0 && <div className='alert alert-danger'> {PSCMessage._0RowsHaveErrorAndAreNotImported.niceToString(res.errorCount)}</div>}
                  {res.errors.length > 0 && <div className='text-danger'><h5>Errors</h5><ul> {res.errors.map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
                </div>,
                buttons: 'ok'
              })
              if (res.importedCount > 0)
                reloadNodes();
            }}>
              {PSCMessage.ImportFromExcel.niceToString()}
            </NavDropdown.Item>
            <NavDropdown.Item onClick={e => {
              e.preventDefault();
              WorkPackageClient.API.exportWorkPackagesToExcel(toLite(projectPlan!));
            }}>
              {PSCMessage.ExportToExcel.niceToString()}
            </NavDropdown.Item>
          </NavDropdown >

          {projectPlan && wpInfos && model.selectedView == 'Effort' && <button type="button" className="btn btn-sm btn-outline-secondary mx-2 py-0" style={{ height: 31 }} onClick={async e => {
            e.preventDefault();
            var res = await MessageModal.show({
              title: WorkPackageMessage.Summary.niceToString(),
              message: WorkPackageMessage.AreYouSureYouWantToOverrideManualDatesByCalculatedDatesInEffortView.niceToString(),
              size: 'md',
              style: 'info',
              buttons: 'yes_no'
            });
            if (res != 'yes')
              return;
            var model = Array.from(wpInfos.values()).filter(wpi => wpi.startDate != null && wpi.endDate != null)
              .map(wpi => SavePlanModel.New({ workPackage: toLite(wpi.wp), startDate: wpi.startDate.toISO()!, endDate: wpi.endDate.toISO()! }));
            Operations.API.executeLite(toLite(projectPlan), ProjectWorkPackageOperation.UpdateManualByEffort.key, model).then(() => {
              Operations.notifySuccess();
              reloadNodes();
            });
          }}><FontAwesomeIcon aria-hidden={true} className='mx-1' icon='arrows-retweet' /> {WorkPackageMessage.UpdateManualByEffort.niceToString()}</button>}

          {projectPlan && wpInfos && model.selectedView == 'Baseline' && <button type="button" className="btn btn-sm btn-outline-secondary me-2 py-0" style={{ height: 31 }} onClick={async e => {
            e.preventDefault();
            var baseline = await Operations.API.constructFromEntity(projectPlan, PlanBaselineOperation.NewPlanBaseLine);
            if (!baseline)
              return;
            Navigator.view(baseline).then(r => reloadPreviousVersion());
          }}><FontAwesomeIcon aria-hidden={true} className='mx-1' icon='plus' /> {WorkPackageMessage.NewBaseline.niceToString()}</button>}
          <EnumLine ctx={modelCtx.subCtx(m => m.selectedView, { formGroupStyle: 'None' })} onChange={forceUpdate} />
        </div>
      </div>
      <div className='d-flex border p-0'>
        <div className={classes('', isInfoExpanded ? "col-xs-12 col-sm-8" : "col-sm-4")} >
          <div className='d-flex align-items-center' style={{ height: 100, backgroundColor: PLAN_HEADER_COLOR }}>
            <div className={classes('d-flex justify-content-between', isInfoExpanded ? "col-sm-3" : "col-sm-9")} >
              <div className='ms-2'>
                {WorkPackageMessage.Name.niceToString()}
                <FontAwesomeIcon
                  className='ms-1'
                  icon='info-circle'
                  fontSize='16'
                  tabIndex={0}
                  title={WorkPackageMessage.WorkPackageWPNameWithHierarchyProjectPhaseWorkPackageWPMilestoneMSUserStoryUSTask.niceToString()}
                  aria-label={WorkPackageMessage.WorkPackageWPNameWithHierarchyProjectPhaseWorkPackageWPMilestoneMSUserStoryUSTask.niceToString()}
                />
              </div>
              <div style={{ height: 14, borderLeft: `2px solid #b9babb`, marginTop: 8, marginRight: 15 }}></div>
            </div>
            <div className={classes('d-flex justify-content-between', isInfoExpanded ? "col-sm-9" : "col-sm-3")}>
              <div className='ms-1'>
                {WorkPackageMessage.Info.niceToString()}
                <FontAwesomeIcon
                  className='ms-1'
                  icon='info-circle'
                  fontSize='16'
                  tabIndex={0}
                  title={model.selectedView == 'Manual' || model.selectedView == 'Baseline' ? WorkPackageMessage.WorkPackageBasicInfoStartDateEndDateWorkDurationPrerequisitesProgress.niceToString() :
                    model.selectedView == 'Effort' ? WorkPackageMessage.WorkPackageEffortInfoAssignedToMinimumEffortRiskDrivenEffortAndPlannedEffort.niceToString() :
                      undefined}
                  aria-label={model.selectedView == 'Manual' || model.selectedView == 'Baseline' ? WorkPackageMessage.WorkPackageBasicInfoStartDateEndDateWorkDurationPrerequisitesProgress.niceToString() :
                    model.selectedView == 'Effort' ? WorkPackageMessage.WorkPackageEffortInfoAssignedToMinimumEffortRiskDrivenEffortAndPlannedEffort.niceToString() :
                      undefined}
                />
              </div>
              {!isMobile && <button type="button" className='btn btn-sm border-0 p-0' onClick={e => {
                e.preventDefault();
                setIsInfoExpanded(a => !a);
              }}><FontAwesomeIcon aria-hidden={true} fontSize='10' icon={isInfoExpanded ? 'chevron-double-left' : 'chevron-double-right'} /></button>}
            </div>
          </div>
          {nodes?.filter(n => n.node.parent == null || expandedNodes.contains(Number(n.node.parent.id))).map((g, index) =>
            <ProjectPlannerRow
              key={g.node.id ?? g.node.temporalId}
              wpTreeHandle={{
                draggedOver,
                draggedNode,
                setDraggedOver,
                setDraggedNode
              }}
              hasWriteAccess={hasWriteAccess}
              node={g.node}
              nodes={nodes}
              focusedNode={focused}
              onFocus={e => handleFocus(e)}
              onSaveAndRemoveLock={(e) => handleSaveAndRemoveLock(e)}
              connections={connections ?? []}
              isInfoExpanded={isInfoExpanded}
              expandedNodes={expandedNodes}
              setExpanded={node => {
                if (expandedNodes.contains(Number(node.id))) {
                  var nodeAndChildren = nodes.filter(n => n.node.routeId?.startsWith(node.routeId!)).map(n => n.node.id);
                  setExpandedNodes(list => list.filter(n => !nodeAndChildren.contains(n)));
                } else {
                  setExpandedNodes(list => [...list, Number(node.id)]);
                }
              }}
              wpInfoMap={wpInfos}
              viewMode={model.selectedView}
              project={projectPlan!.project}
              onReload={reloadNodes}
            />
          )}
        </div>
        {!isMobile && <div className={classes('p-0', isInfoExpanded ? "col-xs-0 col-lg-4" : "col-xs-0 col-lg-9")} ref={divRef} >
          <div className="chart-control-help">
            <VisualTipIcon visualTip={SearchVisualTip.ColumnHelp} content={props => <ChartHelp injected={props} />} />
          </div>
          {nodes && divRef?.current != null && svgRef != null && viewStartDate && viewEndDate && (model.selectedView != 'Effort' || wpInfos) && <ProjectPlannerChart
            div={divRef.current!}
            svgRef={svgRef}
            connections={connections ?? []}
            startDate={viewStartDate}
            endDate={viewEndDate}
            setStartDate={setViewStartDate}
            setEndDate={setViewEndDate}
            projectPlan={projectPlan}
            nodes={nodes}
            expandedNodes={expandedNodes}
            model={model}
            wpInfoMap={wpInfos}
            previousVersionMap={previousVersion}
          />}
        </div>}
      </div>
    </div>
  );
}

function handleDownloadChartClick(svgRef: React.RefObject<SVGSVGElement | null>, nodes: NodeInfo[] | null, expandedNodes: number[], projectPlan: ProjectPlanEntity): React.MouseEventHandler<HTMLButtonElement> | undefined {

  if (!svgRef.current)
    return;

  const originalSVG = svgRef.current;
  const workPackages = nodes!.filter(wpi => wpi.node.parent == null || expandedNodes.contains(Number(wpi.node.parent.id))).map(wpi => wpi.node);

  const clonedSVG = originalSVG.cloneNode(true) as SVGSVGElement;
  clonedSVG.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const svgNS = "http://www.w3.org/2000/svg";
  const headerHeight = 100;
  const rowHeight = 50;
  clonedSVG.querySelectorAll(".exclude-from-export").forEach(el => el.remove());

  // Measure text widths dynamically
  const measureTextWidth = (text: string, fontSize = "12px") => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return 0;
    ctx.font = `${fontSize}`;
    return ctx.measureText(text).width;
  };

  var idNiceName = ProjectWorkPackageEntity.nicePropertyName(wp => wp.id);
  var titleNiceName = ProjectWorkPackageEntity.nicePropertyName(wp => wp.title);
  var startDateNiceName = ProjectWorkPackageEntity.nicePropertyName(wp => wp.startDate);
  var endDateNiceName = ProjectWorkPackageEntity.nicePropertyName(wp => wp.endDate);

  let maxIdWidth = measureTextWidth(idNiceName) + 10;
  let maxTitleWidth = 200;
  let maxStartDateWidth = measureTextWidth(startDateNiceName) + 10;
  let maxEndDateWidth = measureTextWidth(endDateNiceName) + 10;

  workPackages.forEach((wp) => {
    maxIdWidth = Math.max(maxIdWidth, measureTextWidth(wp.routeId ?? ''));
    maxTitleWidth = Math.max(maxTitleWidth, measureTextWidth(wp.title));
    maxStartDateWidth = Math.max(maxStartDateWidth, measureTextWidth(wp.startDate ?? ''));
    maxEndDateWidth = Math.max(maxEndDateWidth, measureTextWidth(wp.endDate ?? ''));
  });

  const columnSpacing = 10; // Space between columns
  const idX = 10;
  const titleX = idX + maxIdWidth + columnSpacing;
  const startDateX = titleX + maxTitleWidth + columnSpacing;
  const endDateX = startDateX + maxStartDateWidth + columnSpacing;
  const listWidth = endDateX + maxEndDateWidth; // Total list width

  // Calculate final SVG size
  const chartBBox = originalSVG.getBBox(); // Get chart width/height
  const finalWidth = listWidth + chartBBox.width;
  const finalHeight = Math.max(chartBBox.height, headerHeight + (workPackages.length + 1) * rowHeight);

  // Create new SVG element
  const newSVG = document.createElementNS(svgNS, "svg");
  newSVG.setAttribute("width", finalWidth.toString());
  newSVG.setAttribute("height", finalHeight.toString());
  newSVG.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  newSVG.setAttribute("shape-rendering", "crispedges");

  const textGroup = document.createElementNS(svgNS, "g");

  const headers = [idNiceName, titleNiceName, startDateNiceName, endDateNiceName];
  const headerXPositions = [idX, titleX, startDateX, endDateX];

  const headerRect = document.createElementNS(svgNS, "rect");
  headerRect.setAttribute("width", listWidth.toString());
  headerRect.setAttribute("height", headerHeight.toString());
  headerRect.setAttribute("fill", PLAN_HEADER_COLOR);
  textGroup.appendChild(headerRect);

  headers.forEach((header, i) => {
    const text = document.createElementNS(svgNS, "text");
    text.setAttribute("x", headerXPositions[i].toString());
    text.setAttribute("y", (headerHeight / 2).toString());
    text.setAttribute("font-size", "14");
    text.setAttribute("font-weight", "bold");
    text.setAttribute("fill", PLAN_TEXT_COLOR);
    text.textContent = header;
    textGroup.appendChild(text);
  });

  var format = 'dd.MM.yyyy';

  workPackages.forEach((wp, index) => {
    const textY = headerHeight + index * rowHeight + rowHeight / 2;
    const lineY = headerHeight + (index + 1) * rowHeight;
    let level = wp.isNew ? 0 : wp.routeId!.split('.').length - 2;
    const textData = [wp.routeId, wp.title?.etc(70 - level * 3), wp.startDate ? DateTime.fromISO(wp.startDate, { zone: 'utc' }).toFormat(format) : '', wp.endDate ? DateTime.fromISO(wp.endDate, { zone: 'utc' }).toFormat(format) : ''];
    const textXPositions = [idX, titleX, startDateX, endDateX];
    const indent = level * 20;
    textData.forEach((text, i) => {
      if (i < 2)
        textXPositions[i] += indent;

      const textElement = document.createElementNS(svgNS, "text");
      textElement.setAttribute("x", textXPositions[i].toString());
      textElement.setAttribute("y", textY.toString());
      textElement.setAttribute("font-size", "12");
      textElement.setAttribute("fill", "black");
      textElement.textContent = text;
      textGroup.appendChild(textElement);

      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", '0')
      line.setAttribute("x2", listWidth.toString())
      line.setAttribute("y1", lineY.toString())
      line.setAttribute("y2", lineY.toString())
      line.setAttribute("stroke", PLAN_LINE_COLOR)
      //line.setAttribute("stroke-width", '1');
      textGroup.appendChild(line)
    })
  })
  newSVG.appendChild(textGroup)

  // Move the chart to the right and append it
  const chartGroup = document.createElementNS(svgNS, "g")
  chartGroup.setAttribute("transform", `translate(${listWidth}, 0)`)
  chartGroup.innerHTML = clonedSVG.innerHTML
  newSVG.appendChild(chartGroup)
  inlineSvgComputedColors(newSVG);

  downloadSVG(newSVG, `${ProjectPlanEntity.niceName()} ${projectPlan!.name}`)
}

function inlineSvgComputedColors(svg: SVGSVGElement): void {

  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-100000px";
  container.style.top = "0";
  container.style.width = "1px";
  container.style.height = "1px";
  container.style.overflow = "hidden";

  container.appendChild(svg);
  document.body.appendChild(container);

  try {
    const elements = svg.querySelectorAll<SVGElement>("*");

    elements.forEach(el => {
      const cs = window.getComputedStyle(el);

      const fill = cs.getPropertyValue("fill").trim();
      if (fill && fill !== "none")
        el.setAttribute("fill", fill);

      const stroke = cs.getPropertyValue("stroke").trim();
      if (stroke && stroke !== "none")
        el.setAttribute("stroke", stroke);

      const stopColor = cs.getPropertyValue("stop-color").trim();
      if (stopColor && stopColor !== "none")
        el.setAttribute("stop-color", stopColor);

      const color = cs.getPropertyValue("color").trim();
      if (color && color !== "none" && el.tagName.toLowerCase() === "text")
        el.setAttribute("fill", el.getAttribute("fill") ?? color);
    });
  } finally {
    container.remove();
  }
}

function useBeforeUnload(shouldWarn: boolean) {
  React.useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (shouldWarn) {
        event.preventDefault();
        // For some browsers, setting a returnValue is necessary.
        event.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [shouldWarn]);
}

export function useLooseChanges(hasChanges: boolean): void {

  let blocker = useBlocker(() => hasChanges);

  React.useEffect(() => {
    if (blocker.state === "blocked") {
      let proceed = window.confirm(JavascriptMessage.loseCurrentChanges.niceToString());
      if (proceed) {
        window.setTimeout(blocker.proceed, 0);
      } else {
        blocker.reset();
      }
    }
  }, [blocker]);
}

export function plusWorkingDays(date: DateTime, daysToAdd: number): DateTime | null {
  let currentDate = DateTime.fromISO(date.toUTC().toISO()!, { zone: 'utc' });
  let addedDays = 0;

  while (addedDays < daysToAdd) {
    currentDate = currentDate.plus({ days: Math.min(1, daysToAdd - addedDays) });
    if (currentDate.weekday < 6) { // Weekday (Monday-Friday)
      addedDays++;
    }
  }
  return currentDate;
}

export function minusWorkingDays(date: DateTime, daysToDecrease: number): DateTime | null {
  let currentDate = DateTime.fromISO(date.toUTC().toISO()!, { zone: 'utc' });
  let addedDays = 0;

  while (addedDays < daysToDecrease) {
    currentDate = currentDate.minus({ days: Math.min(1, daysToDecrease - addedDays) });
    if (currentDate.weekday < 6) { // Weekday (Monday-Friday)
      addedDays++;
    }
  }
  return currentDate;
}

export function roundUpToNearestHalf(value: number): number {
  return Math.ceil(value * 2) / 2;
}

const wrapText = (text: string, maxWidth: number, fontSize = 14) => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return [text];

  ctx.font = `${fontSize}px Arial`;
  const words = text.split(" ");
  let line = "";
  const lines: string[] = [];

  words.forEach((word) => {
    const testLine = line ? `${line} ${word}` : word;
    const textWidth = ctx.measureText(testLine).width;
    if (textWidth > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  });

  if (line) lines.push(line);
  return lines;
};
