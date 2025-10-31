import { message, Modal } from 'antd';
import React from 'react';
import { useBatchUpdateSoftDeletedMutation } from '../../../../graphql/mutations.generated';
import { handleBatchError } from '../../../entity/shared/utils';
import ActionDropdown from '../../../entity/shared/components/styled/search/action/ActionDropdown';
import { useFieldEditor } from '../../productRegistration/ProductContext';
import { DatasetRec } from '../../shared';

type Props = {
    urns: Array<string>;
    disabled: boolean;
    refetch?: () => void;
    bulkDeleteFlag?: boolean;
    setSelectedEntities?: (entities: any) => any;
    diffMap?: Map<string, string>;
    pillCountMap?: Map<string, number>;
};

// eslint-disable-next-line
export default function DeleteDropdown({
    urns,
    disabled = false,
    refetch,
    bulkDeleteFlag = false,
    setSelectedEntities,
    diffMap,
    pillCountMap,
}: Props) {
    const [batchUpdateSoftDeletedMutation] = useBatchUpdateSoftDeletedMutation();

    const editors = {
        datasets: useFieldEditor('datasets'),
    };

    const handleDelete = (urns: string[], diffMap: Map<string, string>, pillCountMap: Map<string, number>) => {
        if (urns.length === 0) {
            message.error('No valid URNs to delete');
            return;
        }

        try {
            const updatedEntitiesList = editors.datasets.current?.filter(
                (entity) => !urns.includes(JSON.parse(entity)?.urn),
            );
            editors.datasets.updateField(updatedEntitiesList);

            diffMap?.forEach((value, key) => {
                urns.forEach((urn) => {
                    if (value === urn) {
                        const pillKey = key?.split('-')[0];
                        if (pillCountMap.has(pillKey)) {
                            const currentCount = pillCountMap.get(pillKey) ?? 0;
                            if (currentCount !== 0) {
                                pillCountMap.set(pillKey, currentCount - 1);
                            }
                        }
                    }
                });
            });
            setSelectedEntities?.([]);
        } catch (error) {
            message.error('Error deleting entity:');
        }
    };

    const batchSoftDelete = () => {
        batchUpdateSoftDeletedMutation({
            variables: {
                input: {
                    urns,
                    deleted: true,
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success({ content: 'Deleted assets!', duration: 2 });
                    setTimeout(() => refetch?.(), 3000);
                }
            })
            .catch((e) => {
                message.destroy();
                message.error(
                    handleBatchError(urns, e, {
                        content: `Failed to delete assets: \n ${e.message || ''}`,
                        duration: 3,
                    }),
                );
            });
    };

    return (
        <>
            <ActionDropdown
                name="Delete"
                actions={[
                    {
                        title: bulkDeleteFlag ? 'Delete' : 'Mark as deleted',
                        onClick: () => {
                            Modal.confirm({
                                title: `Confirm Delete`,
                                content: bulkDeleteFlag
                                    ? 'Are you sure you want to delete selected datasets'
                                    : `Are you sure you want to mark these assets as deleted? This will hide the assets
                                from future DataHub searches. If the assets are re-ingested from an external data platform, they will be restored.`,
                                onOk() {
                                    bulkDeleteFlag ? handleDelete(urns, diffMap, pillCountMap) : batchSoftDelete();
                                },
                                onCancel() {},
                                okText: 'Yes',
                                maskClosable: true,
                                closable: true,
                            });
                        },
                    },
                ]}
                disabled={disabled}
            />
        </>
    );
}
