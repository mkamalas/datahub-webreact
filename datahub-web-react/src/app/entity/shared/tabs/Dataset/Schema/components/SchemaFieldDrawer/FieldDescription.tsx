import { EditOutlined } from '@ant-design/icons';
import { Button, message } from 'antd';
import DOMPurify from 'dompurify';
import React, { useState } from 'react';
import styled from 'styled-components';

import analytics, { EntityActionType, EventType } from '@app/analytics';
import { useEntityData, useMutationUrn, useRefetch } from '@app/entity/shared/EntityContext';
import UpdateDescriptionModal from '@app/entity/shared/components/legacy/DescriptionModal';
import DescriptionSection from '@app/entity/shared/containers/profile/sidebar/AboutSection/DescriptionSection';
import PropagationDetails from '@app/entity/shared/propagation/PropagationDetails';
import { useSchemaRefetch } from '@app/entity/shared/tabs/Dataset/Schema/SchemaContext';
import {
    SectionHeader,
    StyledDivider,
} from '@app/entity/shared/tabs/Dataset/Schema/components/SchemaFieldDrawer/components';
import { getFieldDescriptionDetails } from '@app/entity/shared/tabs/Dataset/Schema/utils/getFieldDescriptionDetails';
import SchemaEditableContext from '@app/shared/SchemaEditableContext';

import { useUpdateDescriptionMutation } from '@graphql/mutations.generated';
import { EditableSchemaFieldInfo, SchemaField, SubResourceType } from '@types';

const EditIcon = styled(Button)`
    border: none;
    box-shadow: none;
    height: 20px;
    width: 20px;
`;

const DescriptionWrapper = styled.div`
    display: flex;
    gap: 4px;
    align-items: center;
    justify-content: space-between;
`;

interface Props {
    expandedField: SchemaField;
    editableFieldInfo?: EditableSchemaFieldInfo;
}

export default function FieldDescription({ expandedField, editableFieldInfo }: Props) {
    const { entityType, entityData } = useEntityData();
    const isSchemaEditableFromContext = React.useContext(SchemaEditableContext);
    const canEdit = entityData?.privileges?.canEditDoc || entityData?.privileges?.canEditFieldDoc;
    const isSchemaEditable = canEdit ? isSchemaEditableFromContext : false;
    const urn = useMutationUrn();
    const refetch = useRefetch();
    const schemaRefetch = useSchemaRefetch();
    const [updateDescription] = useUpdateDescriptionMutation();
    const [isModalVisible, setIsModalVisible] = useState(false);

    // Optum customized code start
    const anyEntityData = entityData as any;
    const fieldPredictedDescriptionMap = anyEntityData?.autoProposedFieldsDescriptionMap || [];
    // Optum customized code end
    
    const sendAnalytics = () => {
        analytics.event({
            type: EventType.EntityActionEvent,
            actionType: EntityActionType.UpdateSchemaDescription,
            entityType,
            entityUrn: urn,
        });
    };

    const refresh: any = () => {
        refetch?.();
        schemaRefetch?.();
    };

    const onSuccessfulMutation = () => {
        refresh();
        sendAnalytics();
        message.destroy();
        message.success({ content: 'Updated!', duration: 2 });
    };

    const onFailMutation = (e) => {
        message.destroy();
        if (e instanceof Error) message.error({ content: `Proposal Failed! \n ${e.message || ''}`, duration: 2 });
    };

    const generateMutationVariables = (updatedDescription: string) => ({
        variables: {
            input: {
                description: DOMPurify.sanitize(updatedDescription),
                resourceUrn: urn,
                subResource: expandedField.fieldPath,
                subResourceType: SubResourceType.DatasetField,
            },
        },
    });

    const { schemaFieldEntity, description } = expandedField;
     // Optum customized code starts

     const getAIDescriptionSuggestion = () => {
        let aiFieldDesc = '';
        let isAISuggestedDesc = false;

        if (entityType !== 'DATASET' || fieldPredictedDescriptionMap.length === 0) {
            return { aiFieldDesc, isAISuggestedDesc };
        }
        const extractedFieldName = (expandedField as SchemaField).fieldPath;
        aiFieldDesc = fieldPredictedDescriptionMap
            ?.find((item) => item?.fieldName === extractedFieldName)?.proposedDescription || '';

        isAISuggestedDesc = aiFieldDesc !== '' && (editableFieldInfo?.description === '' || !editableFieldInfo?.description || !editableFieldInfo);

        return { aiFieldDesc, isAISuggestedDesc };
    };
    const {aiFieldDesc, isAISuggestedDesc} = getAIDescriptionSuggestion();
    // Optum customized code ends
    
    const { displayedDescription, isPropagated, sourceDetail, propagatedDescription } = getFieldDescriptionDetails({
        schemaFieldEntity,
        editableFieldInfo,
        defaultDescription: description,
    });

    const sanitizedDescription = DOMPurify.sanitize(displayedDescription || aiFieldDesc || ''); // Optum customized line
    const baDescription =
        expandedField?.schemaFieldEntity?.businessAttributes?.businessAttribute?.businessAttribute?.properties
            ?.description;
    const baUrn = expandedField?.schemaFieldEntity?.businessAttributes?.businessAttribute?.businessAttribute?.urn;

    return (
        <>
            <DescriptionWrapper>
                <div>
                    <SectionHeader>Description</SectionHeader>
                    <DescriptionWrapper>
                        {isPropagated && <PropagationDetails sourceDetail={sourceDetail} />}
                        {(!!displayedDescription || !!sanitizedDescription) && ( // Optum customized line
                            <DescriptionSection
                                description={displayedDescription || sanitizedDescription || ''} // Optum customized line                                
                                baDescription={baDescription || ''}
                                baUrn={baUrn || ''}
                                isExpandable
                                isAISuggestedDesc={isAISuggestedDesc} // Optum customized line
                            />
                        )}
                    </DescriptionWrapper>
                </div>
                {isSchemaEditable && (
                    <EditIcon
                        data-testid="edit-field-description"
                        onClick={() => setIsModalVisible(true)}
                        icon={<EditOutlined />}
                    />
                )}
                {isModalVisible && (
                    <UpdateDescriptionModal
                        title={(displayedDescription  || sanitizedDescription) ? 'Update description' : 'Add description'} // Optum customized line
                        description={displayedDescription || sanitizedDescription || ''} // Optum customized line
                        original={expandedField.description || ''}
                        onClose={() => setIsModalVisible(false)}
                        onSubmit={(updatedDescription: string) => {
                            message.loading({ content: 'Updating...' });
                            updateDescription(generateMutationVariables(updatedDescription))
                                .then(onSuccessfulMutation)
                                .catch(onFailMutation);
                            setIsModalVisible(false);
                        }}
                        propagatedDescription={propagatedDescription || ''}
                        isAddDesc={!displayedDescription}
                        isAISuggested={isAISuggestedDesc} // Optum customized line
                    />
                )}
            </DescriptionWrapper>
            <StyledDivider />
        </>
    );
}
