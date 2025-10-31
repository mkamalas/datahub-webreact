import { Typography, message } from 'antd';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';

import { useEntityData, useEntityUpdate, useRefetch } from '@app/entity/shared/EntityContext';
import { useGlossaryEntityData } from '@app/entityV2/shared/GlossaryEntityContext';
import { getParentNodeToUpdate, updateGlossarySidebar } from '@app/glossary/utils';
import { useEntityRegistry } from '@app/useEntityRegistry';
import { GenericEntityUpdate } from '../../../types';

import { useUpdateNameMutation } from '@graphql/mutations.generated';
import AISparkleBlueIcon from '../../../../../../images/AISparkleBlueIcon.svg';

export const EntityTitle = styled(Typography.Title)`
    margin-right: 10px;
    width: 70%;
    color: #000000D9 !important;
    font-size: 20px;
    font-style: normal;
    font-weight: 500 !important;
    line-height: 28px;
    font-family: "Enterprise Sans VF" !important;
    &&& {
        margin-bottom: 0;
        word-break: break-all;
    }

    .ant-typography-edit {
        font-size: 16px;
        margin-left: 10px;
    }
`;

const EntityTechnicalName = styled.div`
    display: flex;
    margin-right: 10px;
    width: 70%;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px; /* 157.143% */
    text-transform: lowercase;
    margin-bottom: 0;
    word-break: break-all;
    font-family: "Enterprise Sans VF";
    overflow: hidden;
    text-overflow: ellipsis;
`;

// Optum Customised code starts
const InlineContainer = styled.div`
    display: flex;
    align-items: center;
    color: #000000D9 !important;
    font-size: 13px;
    font-style: normal;
    font-weight: 500 !important;
    font-family: "Enterprise Sans VF" !important;
`;
// Optum Customised code ends

interface Props {
    isNameEditable?: boolean;
}

function EntityName(props: Props) {
    const { isNameEditable } = props;
    const refetch = useRefetch();
    const entityRegistry = useEntityRegistry();
    const { isInGlossaryContext, urnsToUpdate, setUrnsToUpdate } = useGlossaryEntityData();
    const { urn, entityType, entityData } = useEntityData();
    const entityName = entityData ? entityRegistry.getDisplayName(entityType, entityData) : '';
    const entityGenericProps = entityRegistry.getEntity(entityType)?.getGenericEntityProperties(entityData) as any;
    const entityTechnicalName = entityData
          ? entityGenericProps?.properties?.name ||
            entityGenericProps?.name ||
            entityGenericProps?.urn
        : '';
    const [updatedName, setUpdatedName] = useState(entityName);
    const [isEditing, setIsEditing] = useState(false);

    // Optum edited code starts
    const businessName= entityData?.editableProperties?.name || "";
    const anyEntityData = entityData as any;
    const datasetPredictedBusinessName = anyEntityData?.autoProposedBusinessName || "";
    const [AISuggestedFlag, setAISuggestedFlag] = useState(false);
    useEffect(() => {
        if (entityType === 'DATASET' && businessName === "" && datasetPredictedBusinessName !== "" && datasetPredictedBusinessName !== entityTechnicalName) {
            setUpdatedName(datasetPredictedBusinessName);
            setAISuggestedFlag(true);
        }
        else {
            setAISuggestedFlag(false);
            setUpdatedName(entityName);
        }
    }, [entityType, businessName, datasetPredictedBusinessName, entityName, entityTechnicalName]);

    const handleCancel = () => {
        setIsEditing(false);
    };
    // Optum edited code ends

    const [updateName, { loading: isMutatingName }] = useUpdateNameMutation();
    const updateEntity = useEntityUpdate<GenericEntityUpdate>();

    const updateEditableName = (entityNameInput, mutationUrn) => {
        const entityDescription = entityData
            ? entityRegistry.getGenericEntityProperties(entityType, entityData)?.editableProperties?.description
            : '';
        return updateEntity?.({
            variables: {
                urn: mutationUrn,
                input: { editableProperties: { name: entityNameInput, description: entityDescription || '' } },
            },
        });
    };

    const saveName = async (name, urnInput) => {
        try {
            if (entityType !== 'DATASET') {
                await updateName({ variables: { input: { name, urn } } });
            } else {
                await updateEditableName(name, urnInput);
            }
        } catch (e: any) {
            throw new Error(e);
        }
    };

    const handleStartEditing = () => {
        setIsEditing(true);
    };

    const handleChangeName = (name: string) => {
        if (name === entityName) {
            setIsEditing(false);
            return;
        }
        // updateName({ variables: { input: { name, urn } } })
        //     .then(() => {
        //         setUpdatedName(name);
        saveName(name, urn)
            ?.then(() => {
                setUpdatedName(name);
                setIsEditing(false);
                message.success({ content: 'Name Updated', duration: 2 });
                refetch();
                if (isInGlossaryContext) {
                    const parentNodeToUpdate = getParentNodeToUpdate(entityData, entityType);
                    updateGlossarySidebar([parentNodeToUpdate], urnsToUpdate, setUrnsToUpdate);
                }
            })
            .catch((e: unknown) => {
                message.destroy();
                if (e instanceof Error) {
                    message.error({ content: `Failed to update name: \n ${e.message || ''}`, duration: 3 });
                }
            });
    };
    /* Optum Customised code starts */
    const AIBusinessLabel = ({ updatedName }: { updatedName: string }) => (
        <>
            <InlineContainer>
                <img src={AISparkleBlueIcon} alt="" height={10} width={14}/>
                <b>AI Business Label</b>
            </InlineContainer>
            {updatedName}
        </>
    );
     /* Optum Customised code ends */

    return (
        <>
            {isNameEditable ? (
                <EntityTitle
                    level={3}
                    disabled={isMutatingName}
                    editable={{
                        editing: isEditing,
                        onChange: handleChangeName,
                        onStart: handleStartEditing,
                        onCancel: handleCancel, // Optum customized
                        text: updatedName, // Optum customized
                    }}
                >
                    {/* Optum Customised code starts */}
                    {AISuggestedFlag ? <AIBusinessLabel updatedName={updatedName} /> : updatedName}
                    {/* Optum Customised code ends */}

                </EntityTitle>
            ) : (
                 /* Optum Customised code starts */
                AISuggestedFlag ?
                    (<EntityTitle level={3}>{
                        <AIBusinessLabel updatedName={updatedName} />}
                    </EntityTitle> )
                /* Optum Customised code ends */
                    :
                    <EntityTitle level={3}>{entityName}</EntityTitle>
            )}
            {(entityName !== entityTechnicalName || AISuggestedFlag === true) && entityType === 'DATASET'  && ( // Optum customized line
                <EntityTechnicalName>{entityTechnicalName}</EntityTechnicalName>
            )}
        </>
    );
}

export default EntityName;
