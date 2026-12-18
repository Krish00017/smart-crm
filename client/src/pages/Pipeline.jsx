import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, List, Kanban, Trophy, XCircle, User, Clock } from 'lucide-react';
import { dealsApi, stagesApi, lostReasonsApi } from '../services/api';
import { useUIStore } from '../stores/uiStore';
import { formatCurrency, formatDate } from '../utils/format';
import toast from 'react-hot-toast';
import clsx from 'clsx';

function DealCard({ deal, isDragging }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition
  } = useSortable({ id: deal._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={clsx(
        'kanban-card',
        isDragging && 'dragging'
      )}
    >
      <Link to={`/deal/${deal._id}`} className="block">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h4 className="font-medium text-gray-900 text-sm line-clamp-2">
            {deal.title}
          </h4>
          {deal.score > 0 && (
            <span className={clsx(
              'px-1.5 py-0.5 rounded text-xs font-medium flex-shrink-0',
              deal.score >= 70 ? 'bg-green-100 text-green-700' :
              deal.score >= 40 ? 'bg-yellow-100 text-yellow-700' :
              'bg-gray-100 text-gray-700'
            )}>
              {deal.score}
            </span>
          )}
        </div>

        <p className="text-sm text-gray-600 mb-2">
          {deal.contactName || 'No contact'}
          {deal.companyName && <span className="text-gray-400"> • {deal.companyName}</span>}
        </p>

        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-gray-900">
            {formatCurrency(deal.value)}
          </span>
          
          <div className="flex items-center gap-2 text-gray-500">
            {deal.expectedCloseDate && (
              <span className="flex items-center gap-1 text-xs">
                <Clock size={12} />
                {formatDate(deal.expectedCloseDate, 'MMM d')}
              </span>
            )}
          </div>
        </div>

        {deal.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {deal.tags.slice(0, 3).map((tag) => (
              <span
                key={tag._id}
                className="px-1.5 py-0.5 rounded text-xs"
                style={{
                  backgroundColor: tag.color + '20',
                  color: tag.color
                }}
              >
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </Link>
    </div>
  );
}

function DroppableColumn({ stage, deals, children }) {
  return (
    <div className="flex-shrink-0 w-80">
      <div
        className="rounded-t-lg p-3 flex items-center justify-between"
        style={{ backgroundColor: stage.color + '20' }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: stage.color }}
          />
          <h3 className="font-medium text-gray-900">{stage.name}</h3>
          <span className="text-sm text-gray-500">({deals.length})</span>
        </div>
        <span className="text-sm font-medium text-gray-700">
          {formatCurrency(deals.reduce((sum, d) => sum + (d.value || 0), 0))}
        </span>
      </div>

      <div className="bg-gray-50 rounded-b-lg p-2 min-h-[200px] space-y-2">
        <SortableContext items={deals.map(d => d._id)} strategy={verticalListSortingStrategy}>
          {children}
        </SortableContext>
      </div>
    </div>
  );
}

export default function Pipeline() {
  const [viewMode, setViewMode] = useState('board');
  const [activeDeal, setActiveDeal] = useState(null);
  const [showLostModal, setShowLostModal] = useState(null);
  const [lostReasonId, setLostReasonId] = useState('');
  const [lostNotes, setLostNotes] = useState('');
  
  const queryClient = useQueryClient();
  const { openCreateDeal } = useUIStore();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor)
  );

  // Fetch pipeline data
  const { data: pipelineData, isLoading } = useQuery({
    queryKey: ['pipeline', 'opportunity'],
    queryFn: () => dealsApi.getPipeline({ type: 'opportunity' })
  });

  // Fetch lost reasons
  const { data: lostReasonsData } = useQuery({
    queryKey: ['lostReasons'],
    queryFn: () => lostReasonsApi.list({ activeOnly: true })
  });

  // Transition mutation
  const transitionMutation = useMutation({
    mutationFn: ({ dealId, stageId, lostReasonId, lostNotes }) => 
      dealsApi.transition(dealId, { stageId, lostReasonId, lostNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries(['pipeline']);
      toast.success('Deal updated');
    },
    onError: () => toast.error('Failed to update deal')
  });

  const handleDragStart = (event) => {
    const deal = pipelineData?.data?.pipeline
      ?.flatMap(col => col.deals)
      ?.find(d => d._id === event.active.id);
    setActiveDeal(deal);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveDeal(null);

    if (!over) return;

    const dealId = active.id;
    const targetId = over.id;

    // Check if dropped on won/lost zones
    if (targetId === 'won-zone') {
      transitionMutation.mutate({
        dealId,
        stageId: pipelineData?.data?.wonStage?._id
      });
      return;
    }

    if (targetId === 'lost-zone') {
      setShowLostModal(dealId);
      return;
    }

    // Find target stage
    const targetStage = pipelineData?.data?.stages?.find(s => s._id === targetId);
    if (targetStage) {
      transitionMutation.mutate({ dealId, stageId: targetStage._id });
    }
  };

  const handleLostSubmit = () => {
    transitionMutation.mutate({
      dealId: showLostModal,
      stageId: pipelineData?.data?.lostStage?._id,
      lostReasonId,
      lostNotes
    });
    setShowLostModal(null);
    setLostReasonId('');
    setLostNotes('');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const { pipeline, totalValue, totalCount, wonStage, lostStage } = pipelineData?.data || {};

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Pipeline</h1>
          <p className="text-gray-500">
            {totalCount} opportunities • {formatCurrency(totalValue || 0)} total value
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex border rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('board')}
              className={clsx(
                'px-3 py-2 flex items-center gap-1.5 text-sm',
                viewMode === 'board' ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
              )}
            >
              <Kanban size={16} />
              Board
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={clsx(
                'px-3 py-2 flex items-center gap-1.5 text-sm border-l',
                viewMode === 'list' ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
              )}
            >
              <List size={16} />
              List
            </button>
          </div>

          <button
            onClick={() => openCreateDeal({ type: 'opportunity' })}
            className="btn btn-primary"
          >
            <Plus size={18} className="mr-1" />
            New Deal
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      {viewMode === 'board' ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4">
            {pipeline?.map((column) => (
              <DroppableColumn
                key={column.stage._id}
                stage={column.stage}
                deals={column.deals}
              >
                {column.deals.map((deal) => (
                  <DealCard
                    key={deal._id}
                    deal={deal}
                    isDragging={activeDeal?._id === deal._id}
                  />
                ))}
              </DroppableColumn>
            ))}

            {/* Won/Lost drop zones */}
            <div className="flex-shrink-0 w-40 space-y-4">
              <div
                id="won-zone"
                className="bg-green-50 border-2 border-dashed border-green-300 rounded-lg p-4 text-center cursor-pointer hover:bg-green-100 transition-colors"
              >
                <Trophy className="mx-auto text-green-600 mb-2" size={24} />
                <span className="text-sm font-medium text-green-700">Won</span>
              </div>
              <div
                id="lost-zone"
                className="bg-red-50 border-2 border-dashed border-red-300 rounded-lg p-4 text-center cursor-pointer hover:bg-red-100 transition-colors"
              >
                <XCircle className="mx-auto text-red-600 mb-2" size={24} />
                <span className="text-sm font-medium text-red-700">Lost</span>
              </div>
            </div>
          </div>

          <DragOverlay>
            {activeDeal && (
              <div className="kanban-card shadow-lg">
                <h4 className="font-medium text-gray-900 text-sm">{activeDeal.title}</h4>
                <p className="text-sm text-gray-600">{activeDeal.contactName}</p>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      ) : (
        /* List View */
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Deal</th>
                <th>Contact</th>
                <th>Value</th>
                <th>Stage</th>
                <th>Close Date</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {pipeline?.flatMap(col => col.deals).map((deal) => (
                <tr key={deal._id}>
                  <td>
                    <Link
                      to={`/deal/${deal._id}`}
                      className="text-primary-600 hover:text-primary-700 font-medium"
                    >
                      {deal.title}
                    </Link>
                  </td>
                  <td>{deal.contactName || '-'}</td>
                  <td>{formatCurrency(deal.value)}</td>
                  <td>
                    <span
                      className="badge"
                      style={{
                        backgroundColor: deal.currentStage?.color + '20',
                        color: deal.currentStage?.color
                      }}
                    >
                      {deal.currentStage?.name}
                    </span>
                  </td>
                  <td>{deal.expectedCloseDate ? formatDate(deal.expectedCloseDate) : '-'}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <User size={14} className="text-gray-400" />
                      {deal.salespersonUserId?.name || '-'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Lost Reason Modal */}
      {showLostModal && (
        <div className="modal-backdrop" onClick={() => setShowLostModal(null)}>
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Mark Deal as Lost
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lost Reason
                  </label>
                  <select
                    value={lostReasonId}
                    onChange={(e) => setLostReasonId(e.target.value)}
                    className="input"
                  >
                    <option value="">Select a reason...</option>
                    {lostReasonsData?.data?.lostReasons?.map((reason) => (
                      <option key={reason._id} value={reason._id}>
                        {reason.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes (optional)
                  </label>
                  <textarea
                    value={lostNotes}
                    onChange={(e) => setLostNotes(e.target.value)}
                    className="input"
                    rows={3}
                    placeholder="Add any notes about why this deal was lost..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowLostModal(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLostSubmit}
                  disabled={transitionMutation.isPending}
                  className="btn btn-danger"
                >
                  Mark as Lost
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
