import React, { useState } from 'react';
import { Typography, Popover, message } from 'antd';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { useEntityData } from '@app/entity/shared/EntityContext';
import { useEntityRegistry } from '@app/useEntityRegistry';
import { EntityType } from '@types';
import { ProposalStatus } from '@types';
import { GetGlossaryNameForDataProtection, ThinDivider } from '@app/dataforge/shared';
import AITermContent from './AITermContent';
import { NewStyledButton } from '@app/shared/styleUtils';
import { useUpdateProposalsInfoMutation } from '@graphql/mlEnrichments.generated';
import { useBatchAddTermsMutation, useBatchRemoveTermsMutation } from '@graphql/mutations.generated';
import { getAiInfo } from '@app/entity/shared/containers/profile/sidebar/Ownership/ownershipUtils';

const TermLink = styled(Link)`
    display: inline-block;
    margin-bottom: 8px;
`;

interface Props {
    term: any;
    metadataProposalId: string;
    entityUrn?: string;
    entitySubresource?: string;
    canRemove?: boolean;
    readOnly?: boolean;
    highlightText?: string;
    fontSize?: number;
    onOpenModal?: () => void;
    refetch?: () => Promise<any>;
    isAISuggestedGlossaryTerm?: boolean;
}
export default function AIStyledTerm(props: Props) {
    const { term, metadataProposalId, entityUrn, readOnly, isAISuggestedGlossaryTerm, refetch } = props;
    const entityRegistry = useEntityRegistry();
    const { entityType, entityData } = useEntityData();

    const [showAISparkleIcon, setShowAISparkleIcon] = useState(true);
    const [glossaryTerms, setGlossaryTerms] = useState<string[]>([term]); // Manage glossary terms locally
    const [updateProposals] = useUpdateProposalsInfoMutation();
    const [batchAddTermsMutation] = useBatchAddTermsMutation();
    let isOwner = false;
    const canEditTerms = entityData?.privileges?.canEditTerms || isOwner || false;

    const proposalUrn = 'urn:li:metadataProposal:' + metadataProposalId;

    const updateGlossaryTerms = async (urn: string, status: ProposalStatus) => {
        try {
            await updateProposals({
                variables: {
                    urn: urn,
                    input: {
                        proposalStatus: status,
                    },
                },
            });
        } catch (error) {
            console.error('Failed to update proposal status:', error);
        }
    };

    const batchAddGlossaryTerms = async (entityUrns: Array<string>) => {
        try {
            const response = await batchAddTermsMutation({
                variables: {
                    input: {
                        termUrns: [term],
                        resources: entityUrns.map((entityUrn) => ({
                            resourceUrn: entityUrn,
                        })),
                    },
                },
            });

            if (!response.errors) {
                message.success({
                    content: `Added Glossary Term to entities!`,
                    duration: 2,
                });
            }
        } catch (error) {
            message.error({
                content: `Failed to add glossary term. Please try again.`,
                duration: 3,
            });
        }
    };
    const handleApprove = async () => {
        try {
            await updateGlossaryTerms(proposalUrn, ProposalStatus.Accepted);
            await batchAddGlossaryTerms([entityUrn!]);
    
            // Update only the specific term being approved
            setGlossaryTerms((prevTerms) => {
                const filteredTerms = prevTerms.filter((existingTerm) => existingTerm !== term);
                return [...filteredTerms, term];
            });
    
            if (refetch) {
                await refetch();
            }
        } 
        
        catch (error) {
            console.error('Failed to approve glossary term:', error);
            message.error({
                content: 'Failed to update glossary term. Please try again.',
                duration: 3,
            });
        }
    };

    const handleDecline = async () => {
        try {
            await updateGlossaryTerms(proposalUrn, ProposalStatus.Rejected);
            setGlossaryTerms((prevTerms) => prevTerms.filter((existingTerm) => existingTerm !== term));

            message.success({
                content: 'Glossary term declined successfully!',
                duration: 2,
            });
            if (refetch) {
                await refetch();
            }
        } catch (error) {
            console.error('Failed to decline glossary term:', error);
            message.error({
                content: 'Failed to decline glossary term. Please try again.',
                duration: 3,
            });
        }
    };

    return entityType === EntityType.Dataset ? (
        <Popover
            overlayStyle={{ maxWidth: '271px' }}
            placement="left"
            title={
                <Typography.Text strong>
                    {GetGlossaryNameForDataProtection(term)}
                </Typography.Text>
            }
            content={
                <div style={{ fontFamily: "Enterprise Sans VF" }}>
                    <Typography.Paragraph type="secondary">
                        {getAiInfo()}
                    </Typography.Paragraph>
                    {canEditTerms &&
                    <div style={{ display: 'flex', gap: '8px', marginTop: '8px', marginLeft: '30px' }}>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={handleDecline}
                        >
                            Decline
                        </NewStyledButton>
                        <NewStyledButton
                            baseColor="#0066F5"
                            isPrimary={true}
                            onClick={handleApprove}
                        >
                            Approve
                        </NewStyledButton>
                    </div>}
                    <ThinDivider />
                </div>
            }
        >
            {glossaryTerms.map((glossaryTerm) => (
                <TermLink to={entityRegistry.getEntityUrl(EntityType.GlossaryTerm, glossaryTerm)} key={glossaryTerm}>
                    <AITermContent {...props} showAISparkleIcon={showAISparkleIcon} />
                </TermLink>
            ))}
        </Popover>
    ) : <>({
        glossaryTerms.map((glossaryTerm) => (
            <TermLink to={entityRegistry.getEntityUrl(EntityType.GlossaryTerm, glossaryTerm)} key={glossaryTerm}>
                <AITermContent {...props} showAISparkleIcon={showAISparkleIcon} />
            </TermLink>
        ))
    })
    </>;
}
